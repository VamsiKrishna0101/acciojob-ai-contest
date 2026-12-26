import { Check, LoaderCircle, ShieldAlert } from "lucide-react";
import { rupees, toYou } from "@/lib/api";
import type { ToolCall } from "@/lib/types";

/** What Genie did, one readable line per tool call. Open a line for the raw data. */
export function ToolTrace({ calls }: { calls: ToolCall[] }) {
  if (calls.length === 0) return null;
  return (
    <ol aria-label="What Genie did" className="mb-2 space-y-0.5 text-[0.92rem] text-kokum-soft">
      {calls.map((call) => {
        const refused = Boolean(call.output?.error);
        const Icon = call.running ? LoaderCircle : refused ? ShieldAlert : Check;
        return (
          <li key={call.id}>
            <details className="group">
              <summary className="flex list-none items-start gap-2 rounded py-0.5 hover:text-kokum [&::-webkit-details-marker]:hidden">
                <Icon
                  size={16}
                  aria-hidden
                  className={`mt-1 shrink-0 ${call.running ? "animate-spin" : refused ? "text-mirchi" : "text-leaf"}`}
                />
                <span className={refused ? "text-mirchi" : ""}>{toYou(describe(call))}</span>
              </summary>
              <pre className="my-1 ml-6 max-h-64 overflow-auto rounded-md bg-white p-3 text-xs leading-relaxed whitespace-pre-wrap text-kokum">
                {`${call.name} ${JSON.stringify(call.input, null, 2)}\n\n${JSON.stringify(call.output, null, 2) ?? "Running"}`}
              </pre>
            </details>
          </li>
        );
      })}
    </ol>
  );
}

function describe({ name, input, output, running }: ToolCall): string {
  const error = output?.error;
  switch (name) {
    case "search_restaurants": {
      const what = describeSearch(input);
      if (running) return `Searching for ${what}`;
      if (error) return `Search failed: ${error.message}`;
      if (output?.no_match) return `Searched for ${what}. ${output.no_match.reason}`;
      const count = output?.restaurants?.length ?? 0;
      return `Searched for ${what}. Found them at ${count} ${count === 1 ? "restaurant" : "restaurants"}`;
    }
    case "get_menu":
      return output?.restaurant ? `Read the menu at ${output.restaurant.name}` : "Reading the menu";
    case "add_to_cart": {
      if (error) return `Not added. ${error.message}`;
      if (running) return "Updating the cart";
      const line = output?.items?.find((item: any) => item.dish_id === input.dish_id);
      return line ? `Cart now has ${line.quantity} × ${line.name}` : "Removed a dish from the cart";
    }
    case "view_cart":
      return "Looked at the cart";
    case "preview_order":
      if (error)
        return error.code === "WAIT_FOR_USER" ? "Waiting for your answer" : `Can't order this yet. ${error.message}`;
      return running
        ? "Checking the order"
        : `Checked the order: ${rupees(output.total)}, about ${output.eta_minutes} min`;
    case "place_order":
      if (error?.code === "SECOND_CONFIRMATION_REQUIRED") return "Over ₹2,000, so a second yes is needed";
      if (error?.code === "USER_HAS_NOT_CONFIRMED") return "Safety check stopped an order you had not confirmed";
      if (error?.code === "WAIT_FOR_USER") return "Safety check stopped Genie from confirming for you";
      if (error) return `Not ordered. ${error.message}`;
      return running ? "Placing the order" : "Placed the order";
    case "track_order":
      return error ? "No order to track" : "Checked your order";
    case "cancel_order":
      return error ? `Not cancelled. ${error.message}` : "Cancelled the order";
    default:
      return name;
  }
}

function describeSearch(input: Record<string, any>): string {
  const adjectives = [input.min_spice >= 3 && "spicy", input.max_spice <= 2 && "mild", input.veg_only && "veg"].filter(
    Boolean,
  );
  const subject = input.query ? `“${input.query}”` : input.cuisine ? `${input.cuisine} dishes` : "dishes";
  const limits = [
    input.exclude_allergens?.length && `without ${input.exclude_allergens.join(", ").replaceAll("_", " ")}`,
    input.max_price && `up to ${rupees(input.max_price)}`,
    input.max_eta_minutes && `within ${input.max_eta_minutes} min`,
    input.min_rating && `rated ${input.min_rating}+`,
  ].filter(Boolean);
  return [...adjectives, subject, ...limits].join(" ");
}
