import type { Allergen } from "../policy/policy.types.js";
import { findAllergens, findMaxTotal } from "./agent.limits.js";
import type { ChatMessage } from "./agent.types.js";

// Decides, in code, what the model may do in this turn. The model can ask for
// anything; only calls that pass through here reach our MCP server.

type ToolInput = Record<string, unknown>;
type Decision = { input: ToolInput } | { blocked: { code: string; message: string } };

interface Known {
  /** The limit already saved on the user's cart, if any. */
  cartLimit?: number | null;
  /** Dishes the user chose before: what is in the cart, and what they usually order. */
  dishIds?: readonly string[];
}

export function createGate(history: readonly ChatMessage[], userText: string, { cartLimit, dishIds = [] }: Known = {}) {
  const confirmationId = findShownConfirmation(history);
  const saidYes = isYes(userText);
  const allergens = [...new Set([...history.flatMap(findAllergensIn), ...findAllergens(userText)])];
  const limitNow = findMaxTotal(userText);
  const limitBefore = findOpenLimit(history) ?? cartLimit ?? undefined;
  const agreedTotal = agrees(userText) ? findRefusedTotal(history) : undefined;
  let orderAttempted = false;

  /** `results` is what the tools returned so far in this reply. The user has not seen that yet. */
  return function check(tool: string, input: ToolInput, results: readonly unknown[] = []): Decision {
    // One yes is worth one attempt. Without this, the model answers "confirm again"
    // itself, or makes a new preview, which would restart the two confirmations.
    if (orderAttempted && (tool === "place_order" || tool === "preview_order")) {
      return {
        blocked: {
          code: "WAIT_FOR_USER",
          message: "Call no more tools. Tell the user the result of place_order. If it needs another confirmation, ask for one more yes.",
        },
      };
    }

    switch (tool) {
      case "place_order":
        if (!confirmationId || !saidYes) {
          return {
            blocked: {
              code: "USER_HAS_NOT_CONFIRMED",
              message:
                "Not ordered. The user must first see a preview, then say yes in their next message. Call preview_order if needed, show it, ask, and stop.",
            },
          };
        }
        orderAttempted = true;
        // The model does not get to choose which confirmation is used.
        return { input: { confirmation_id: confirmationId } };

      case "cancel_order":
        return saidYes || /cancel|radd|रद्द/i.test(userText)
          ? { input }
          : { blocked: { code: "USER_DID_NOT_ASK", message: "Only cancel if the user asks for it." } };

      case "search_restaurants":
        return { input: withAllergens(input, "exclude_allergens", allergens) };

      case "add_to_cart": {
        const dishId = String(input.dish_id);
        const isRemoval = input.mode === "set" && input.quantity === 0;
        const isChosen =
          dishIds.includes(dishId) ||
          history.some((message) => message.role === "assistant" && mentions(toolResults(message), dishId)) ||
          letsGenieChoose(userText) ||
          namesDish(userText, dishId, results);
        if (!isRemoval && !isChosen) {
          return {
            blocked: {
              code: "USER_HAS_NOT_CHOSEN",
              message:
                "Not added. The user has not chosen this dish yet. Call no more tools: offer up to 3 dishes from the search result with their prices, and ask which one they want.",
            },
          };
        }
        const next = withAllergens(input, "avoid_allergens", allergens);
        const maxTotal = chooseMaxTotal(input.max_total as number | null | undefined, limitNow, limitBefore, agreedTotal);
        return { input: maxTotal === undefined ? next : { ...next, max_total: maxTotal } };
      }

      default:
        return { input };
    }
  };
}

/**
 * The confirmation id in the message right before the user's answer. Anything older
 * doesn't count, because then "yes" may be the answer to a different question.
 */
export function findShownConfirmation(history: readonly ChatMessage[]): string | undefined {
  const last = history.at(-1);
  if (last?.role !== "assistant") return undefined;
  return toolResults(last)
    .map(({ tool, output }) => {
      if (tool === "preview_order") return output.confirmation_id;
      if (tool === "place_order" && output.error?.code === "SECOND_CONFIRMATION_REQUIRED") {
        return output.error.details?.confirmation_id;
      }
    })
    .findLast((id) => typeof id === "string");
}

const YES =
  /\b(yes|yeah|yep|yup|ok|okay|sure|confirm(ed)?|go ahead|do it|place (it|the order|my order)|order it|haan?|ji|theek hai|thik hai|kar do|kardo|kar dijiye|kar dijie|karo|mangwa do|manga do)\b|हाँ|हां|जी|ठीक है|कर दो|👍|✅/iu;
/** Any sign of a doubt, a change or a question means it is not a clear yes. */
const NOT_A_CLEAR_YES =
  /\b(do kar ?do|no|not|don'?t|dont|never|wait|stop|cancel|but|instead|change|remove|swap|replace|add|except|only if|unless|later|else|other|another|different|more|what|which|how|why|show|nahi|nahin|nai|mat|ruko|ruk|lekin|par|badal|aur|kya|kitn[aei]|kam|zyada|thoda|hata(o|do)?|doosra|dusra)\b|नहीं|मत|रुको|लेकिन|दो कर दो|और|क्या|कितन|कम|ज़्यादा|ज्यादा|थोड़ा|हटा|बदल|दूसर|\?|\d/iu;
const MAX_YES_LENGTH = 80;

/** Deliberately strict: when unsure, Genie asks again instead of ordering. */
export function isYes(text: string): boolean {
  const clean = text.trim().replace(/’/g, "'");
  return clean.length <= MAX_YES_LENGTH && YES.test(clean) && !NOT_A_CLEAR_YES.test(clean);
}

/**
 * The model may lower the user's limit but never raise it. In an eval, it answered a
 * refusal at ₹150 by sending ₹300. Only the user can raise it, with a new amount or by
 * agreeing to the total that was refused.
 */
function chooseMaxTotal(fromModel: number | null | undefined, now?: number, before?: number, agreedTotal = 0) {
  if (now === undefined && before === undefined) return fromModel;
  const highest = now ?? Math.max(before!, agreedTotal);
  return Math.min(fromModel ?? highest, highest);
}

const mentions = (results: unknown, dishId: string) => JSON.stringify(results).includes(`"${dishId}"`);

/** "Surprise me", "kuch bhi": the user leaves the choice to Genie. */
export function letsGenieChoose(text: string): boolean {
  return (
    /\b(surprise me|(you|u) (can )?(choose|pick|decide)|your (choice|pick)|up to you|(choose|pick|decide) for me|whatever|anything (is fine|works|will do)|kuch bhi|(tum|aap|tu) (hi |khud )?(choose|pick|decide|chun)|(tumhari|aapki|apni) (pasand|choice|marzi))\b|कुछ भी|(तुम|आप) (ही |खुद )?चुन|(तुम्हारी|आपकी|अपनी) पसंद/iu.test(text) &&
    !/\b(don'?t|do not|never|mat)\b|मत/iu.test(text)
  );
}

/** "Masala Dosa from Sweet Corner 85" leaves nothing to choose, even if it was not on the screen before. */
function namesDish(text: string, dishId: string, results: readonly unknown[]): boolean {
  const said = text.toLowerCase();
  const isSaid = (name: string) => said.includes(name.replace(/ \(\w+\)$/, "").toLowerCase());
  return (results as any[]).some((result) => {
    const kitchens = result?.dishes ? [{ ...result.restaurant, dishes: result.dishes }] : (result?.restaurants ?? []);
    return kitchens.some(
      ({ name, dishes }: any) => isSaid(name) && dishes.some((dish: any) => dish.id === dishId && isSaid(dish.name)),
    );
  });
}

/** Looser than isYes, because going over a limit still doesn't order anything. */
function agrees(text: string): boolean {
  return (
    /\b(yes|yeah|yep|ok|okay|sure|fine|go (ahead|higher|over)|no problem|haan?|ji|theek|thik|chalega)\b|हाँ|हां|ठीक|चलेगा/iu.test(text) &&
    !/\b(no(?! problem)|not|don'?t|never|nahi|nahin|mat)\b|नहीं|मत/iu.test(text)
  );
}

/** The total that was over the limit, if Genie's last message was about that. */
function findRefusedTotal(history: readonly ChatMessage[]): number | undefined {
  const last = history.at(-1);
  if (last?.role !== "assistant") return undefined;
  const refusal = toolResults(last).findLast(({ output }) => output.error?.code === "OVER_MAX_TOTAL")?.output.error;
  return refusal?.details?.find?.((violation: { total?: number }) => violation.total)?.total;
}

/** A limit the user gave earlier that the cart doesn't know about yet. */
function findOpenLimit(history: readonly ChatMessage[]): number | undefined {
  let limit: number | undefined;
  for (const message of history) {
    if (message.role === "user") limit = findMaxTotal(textOf(message)) ?? limit;
    else if (toolResults(message).some(({ tool, output }) => tool === "add_to_cart" && !output.error)) {
      limit = undefined; // Saved on the cart from here on.
    }
  }
  return limit;
}

function withAllergens(input: ToolInput, field: string, fromChat: Allergen[]): ToolInput {
  const fromModel = Array.isArray(input[field]) ? (input[field] as string[]) : [];
  const all = [...new Set([...fromModel, ...fromChat])];
  return all.length > 0 ? { ...input, [field]: all } : input;
}

const findAllergensIn = (message: ChatMessage) => (message.role === "user" ? findAllergens(textOf(message)) : []);

export function textOf(message: ChatMessage): string {
  return message.parts.map((part) => (part.type === "text" ? part.text : "")).join(" ");
}

function toolResults(message: ChatMessage): { tool: string; output: any }[] {
  return message.parts.flatMap((part) =>
    part.type === "dynamic-tool" && part.state === "output-available" && part.output
      ? [{ tool: part.toolName, output: part.output }]
      : [],
  );
}
