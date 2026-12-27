import { toYou, rupees } from "./api";
import { distinctDishes } from "./dishes";
import { pendingPreview, toolCallsOf, type ChatMessage, type Preview, type ToolCall, type VegType } from "./types";

/** What the food side of the chat shows. It follows from the conversation, so a reload shows the same. */
export type Board = (
  { kind: "start" } | DishBoard | { kind: "check"; preview: Preview } | { kind: "order"; orderId: string }
) & {
  /** The message it belongs to. On phones it is shown right below that one. */
  after?: string;
};

export interface DishBoard {
  kind: "dishes";
  title: string;
  note?: string;
  dishes: BoardDish[];
  loading?: boolean;
}

export interface BoardDish {
  id: string;
  name: string;
  price: number;
  vegType: VegType;
  rating: number;
  etaMinutes: number | null;
  restaurantName: string;
}

/** One large dish, four beside it, and one more row if no dish has to be repeated for it. */
const MIN_DISHES = 5;
const MAX_DISHES = 9;

/** The latest step of Genie that has something to show. `busy`: Genie is still answering. */
export function boardOf(messages: ChatMessage[], busy: boolean): Board {
  const last = messages.at(-1);
  // Only the latest preview can be confirmed. After the yes it stays until Genie has something newer.
  const before = busy ? messages.findLast((message) => message.role === "assistant" && message !== last) : undefined;
  for (const message of messages.toReversed()) {
    const preview = message === last || message === before ? pendingPreview(message) : null;
    if (preview) return { kind: "check", preview, after: message.id };
    const live = busy && message === last;
    for (const call of toolCallsOf(message).toReversed()) {
      const board = boardOfCall(call, live);
      if (board) return { ...board, after: message.id };
    }
  }
  return { kind: "start" };
}

function boardOfCall({ name, input, output, running }: ToolCall, live: boolean): Board | null {
  if (name === "search_restaurants" && running && live) {
    return { kind: "dishes", title: searchTitle(input), dishes: [], loading: true };
  }
  if (!output || output.error) return null;
  if (output.order_id) return { kind: "order", orderId: output.order_id };
  if (name === "get_menu") {
    const suitable = output.dishes.filter((dish: any) => dish.suitable);
    return {
      kind: "dishes",
      title: output.restaurant.name,
      dishes: pickDishes([{ ...output.restaurant, dishes: suitable }]),
    };
  }
  if (name === "search_restaurants") {
    const { restaurants, no_match } = output;
    return no_match
      ? {
          kind: "dishes",
          title: "The closest I found",
          note: toYou(no_match.reason),
          dishes: pickDishes(no_match.alternatives),
        }
      : { kind: "dishes", title: searchTitle(input), dishes: pickDishes(restaurants, input.sort_by) };
  }
  return null;
}

/**
 * The best dish of each restaurant, then the second best of each, and so on. The same dish
 * from two kitchens comes last. Takes results of the API and of the MCP server.
 */
export function pickDishes(restaurants: any[], sortBy?: string): BoardDish[] {
  const menus = restaurants.map(({ name, dishes }) =>
    distinctDishes<any>(dishes).map((dish): BoardDish => ({
      id: dish.id,
      name: dish.name,
      price: dish.price,
      rating: dish.rating,
      vegType: dish.vegType ?? dish.veg_type,
      etaMinutes: dish.etaMinutes ?? dish.eta_minutes,
      restaurantName: name,
    })),
  );
  const rounds = Math.max(0, ...menus.map((menu) => menu.length));
  const inTurn = Array.from({ length: rounds }, (_, round) => menus.flatMap((menu) => menu[round] ?? [])).flat();
  const distinct = distinctDishes(inTurn);
  const picked = [...new Set([...distinct, ...inTurn])].slice(0, clamp(distinct.length, MIN_DISHES, MAX_DISHES));
  if (sortBy === "price") return picked.sort((a, b) => a.price - b.price);
  if (sortBy === "eta") return picked.sort((a, b) => (a.etaMinutes ?? 0) - (b.etaMinutes ?? 0));
  return picked;
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/** "Spicy South Indian, under ₹300": what Genie understood. */
function searchTitle(input: Record<string, any>): string {
  const taste = input.min_spice >= 3 ? "spicy" : input.max_spice <= 2 ? "mild" : "";
  const subject = [taste, input.query ?? input.cuisine].filter(Boolean).join(" ");
  const limits = [
    input.max_price && `under ${rupees(input.max_price)}`,
    input.max_eta_minutes && `within ${input.max_eta_minutes} min`,
  ].filter(Boolean);
  const fallback = input.sort_by === "eta" ? "fastest to you" : input.sort_by === "price" ? "cheapest near you" : "";
  const title = [subject || (limits.length ? "" : fallback || "best near you"), ...limits].filter(Boolean).join(", ");
  return title.charAt(0).toUpperCase() + title.slice(1);
}
