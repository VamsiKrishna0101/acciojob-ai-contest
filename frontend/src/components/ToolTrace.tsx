import { Check, ChevronRight, LoaderCircle, ShieldAlert } from "lucide-react";
import { rupees, toYou } from "@/lib/api";
import type { ToolCall } from "@/lib/types";

/** What Genie did, one readable line per tool call. Open a line for the raw data. */
export function ToolTrace({ calls }: { calls: ToolCall[] }) {
  if (calls.length === 0) return null;
  return (
    <ol aria-label="What Genie did" className="mb-3 text-[0.9375rem] leading-snug text-muted">
      {calls.map((call, index) => {
        const refused = Boolean(call.output?.error);
        const Icon = call.running ? LoaderCircle : refused ? ShieldAlert : Check;
        return (
          <li key={call.id} className="relative pb-1">
            {/* The line to the next step. */}
            {index < calls.length - 1 && (
              <span aria-hidden className="absolute top-6 bottom-0 left-[0.5625rem] w-px bg-line" />
            )}
            <details className="group">
              <summary className="flex list-none items-start gap-2.5 rounded py-0.5 hover:text-ink [&::-webkit-details-marker]:hidden">
                <span
                  className={`mt-0.5 flex size-[1.1875rem] shrink-0 items-center justify-center rounded-full ${call.running ? "text-ink" : refused ? "bg-bad-soft text-bad" : "bg-good-soft text-good"}`}
                >
                  <Icon size={12} aria-hidden strokeWidth={3} className={call.running ? "animate-spin" : ""} />
                </span>
                <span className={refused ? "text-bad" : ""}>{toYou(describe(call))}</span>
                <ChevronRight
                  size={15}
                  aria-hidden
                  className="mt-1 shrink-0 opacity-0 transition-transform group-open:rotate-90 group-open:opacity-100 group-hover:opacity-100"
                />
              </summary>
              <pre className="my-1.5 ml-7 max-h-64 overflow-auto rounded-xl bg-page p-3 text-xs leading-relaxed whitespace-pre-wrap text-ink">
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
      if (error?.code === "USER_HAS_NOT_CHOSEN") return "Safety check stopped a dish you had not chosen";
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

const foodOf = (cuisine: string) =>
  ({ Desserts: "desserts", Healthy: "healthy dishes", "Street Food": "street food" })[cuisine] ?? `${cuisine} dishes`;

function describeSearch(input: Record<string, any>): string {
  const adjectives = [input.min_spice >= 3 && "spicy", input.max_spice <= 2 && "mild", input.veg_only && "veg"].filter(
    Boolean,
  );
  const subject = input.query ? `“${input.query}”` : input.cuisine ? foodOf(input.cuisine) : "dishes";
  const limits = [
    input.exclude_allergens?.length && `without ${input.exclude_allergens.join(", ").replaceAll("_", " ")}`,
    input.max_price && `up to ${rupees(input.max_price)}`,
    input.max_eta_minutes && `within ${input.max_eta_minutes} min`,
    input.min_rating && `rated ${input.min_rating}+`,
  ].filter(Boolean);
  return [...adjectives, subject, ...limits].join(" ");
}
