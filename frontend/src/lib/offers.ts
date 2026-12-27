import { dishesOf, kitchensOf, namedDishes, type BoardDish } from "./dishes";
import { textOf, toolCallsOf, type ChatMessage } from "./types";

/** A dish to choose, and why Genie thinks it suits the user. */
export interface Offer {
  dish: BoardDish;
  why?: string;
}

/** Words that join a reason to its sentence: "which is", "because it's", "jo". */
const CONNECTORS = /^(?:(?:which|because|since|as|jo)\s+)?(?:(?:it['’]s|it is|it|is)\s+)?/i;
const LIST_ITEM = /^\s*(?:[-•*]|\d\.)\s+/;

/** Splits a reply into what Genie says before the dishes, the dishes, and the question after them. */
export function readOffers(messages: ChatMessage[], index: number, isWriting: boolean) {
  const message = messages[index]!;
  const text = textOf(message).replaceAll("**", "");
  const dishes = foundBefore(messages.slice(0, index + 1));
  const lines = text.split("\n");
  const offers = new Map<number, Offer>();
  lines.forEach((line, number) => {
    const [dish] = LIST_ITEM.test(line) ? namedDishes(line, dishes) : [];
    if (!dish || [...offers.values()].some((offer) => offer.dish === dish)) return;
    const isHalf = isWriting && number === lines.length - 1 && !line.includes(dish.restaurantName);
    offers.set(number, { dish, why: isHalf ? "" : reasonIn(line, dish) });
  });
  if (offers.size === 0) {
    // Not a list, such as a spoken answer. Half a list item is not shown while Genie is writing it.
    const isHalf = isWriting && LIST_ITEM.test(`${lines.at(-1)} `);
    const before = (isHalf ? lines.slice(0, -1) : lines).join("\n").trim();
    return { before, offers: namedDishes(text, dishes).map((dish): Offer => ({ dish })), after: "" };
  }
  const [first, last] = [Math.min(...offers.keys()), Math.max(...offers.keys())];
  const rest = lines.slice(first).filter((line, number) => !offers.has(first + number));
  const isHalf = isWriting && lines.length - 1 > last && LIST_ITEM.test(`${lines.at(-1)} `);
  return {
    before: lines.slice(0, first).join("\n").trim(),
    offers: [...offers.values()],
    after: (isHalf ? rest.slice(0, -1) : rest).join("\n").trim(),
  };
}

/** The dishes the user can choose from after this conversation. */
export const offersOf = (messages: ChatMessage[]): Offer[] =>
  messages.at(-1)?.role === "assistant" ? readOffers(messages, messages.length - 1, false).offers : [];

/** What the latest search or menu found. Once something is in the cart, the question is another one. */
function foundBefore(messages: ChatMessage[]): BoardDish[] {
  const isAboutCart = toolCallsOf(messages.at(-1)!).some(
    ({ name, output }) => output && !output.error && !kitchensOf(name, output),
  );
  if (isAboutCart) return [];
  for (const { name, output } of messages.flatMap(toolCallsOf).toReversed()) {
    const kitchens = kitchensOf(name, output);
    if (kitchens) return kitchens.flatMap(dishesOf);
  }
  return [];
}

/** "- Masala Dosa for ₹272 from Sweet Corner 85, the best rated." is about "The best rated". */
function reasonIn(line: string, { restaurantName }: BoardDish): string {
  const [, name, rest = line.replace(/^.*?₹\s?\d[\d,]*/, "")] =
    line.match(new RegExp(`(${escape(restaurantName)})(.*)`)) ?? [];
  // The row shows the restaurant already. In Hinglish a small word can follow it: "Sweet Corner 85 se".
  const words = name ? rest.replace(/^\s+(se|ka|ki|ke|mein|par|में|से|का|की)(?=[\s,])/, "") : rest;
  const reason = words.replace(/^[\s,.:;–—-]+|[\s.]+$/g, "").replace(CONNECTORS, "");
  return reason.charAt(0).toUpperCase() + reason.slice(1);
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
