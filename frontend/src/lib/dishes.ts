import type { VegType } from "./types";

/** A dish with all that a card of it shows. */
export interface BoardDish {
  id: string;
  name: string;
  price: number;
  vegType: VegType;
  rating: number;
  etaMinutes: number | null;
  restaurantName: string;
}

/** "Idli Sambar (Large)" is the size "Large" of "Idli Sambar". No size means regular. */
export function splitSize(name: string): { base: string; size: string } {
  const [, base, size] = name.match(/^(.*?)(?: \((Regular|Large|Special|Combo)\))?$/)!;
  return { base: base!, size: size ?? "Regular" };
}

/** Keeps one size of each dish. */
export function distinctDishes<T extends { name: string }>(dishes: T[]): T[] {
  const seen = new Set<string>();
  return dishes.filter(({ name }) => {
    const { base } = splitSize(name);
    return seen.has(base) ? false : seen.add(base);
  });
}

/** A dish and its sizes. */
export type MenuEntry<T> = [name: string, sizes: T[]];

/**
 * One entry for each dish, with its sizes from the cheapest to the most expensive.
 * Some kitchens list the same dish and size twice: the better rated one is shown.
 */
export function groupBySize<T extends { name: string; price: number; rating: number }>(dishes: T[]): MenuEntry<T>[] {
  const byName = new Map<string, T>();
  for (const dish of dishes.toSorted((a, b) => a.rating - b.rating)) {
    const { base, size } = splitSize(dish.name);
    byName.set(`${base}, ${size}`, dish);
  }
  const sorted = [...byName.values()].sort((a, b) => a.price - b.price);
  return [...Map.groupBy(sorted, (dish) => splitSize(dish.name).base)];
}

/** The usual size goes without saying where there is little room. */
export const shortName = (name: string) => name.replace(" (Regular)", "");

/** The restaurants with their dishes, if this tool call found any. */
export function kitchensOf(name: string, output: any): any[] | null {
  if (!output || output.error) return null;
  if (name === "get_menu")
    return [{ ...output.restaurant, dishes: output.dishes.filter((dish: any) => dish.suitable) }];
  if (name === "search_restaurants") return output.no_match?.alternatives ?? output.restaurants;
  return null;
}

/** Takes a restaurant from the API or from the MCP server. */
export const dishesOf = ({ name, dishes }: any): BoardDish[] =>
  dishes.map((dish: any) => ({
    id: dish.id,
    name: dish.name,
    price: dish.price,
    rating: dish.rating,
    vegType: dish.vegType ?? dish.veg_type,
    etaMinutes: dish.etaMinutes ?? dish.eta_minutes,
    restaurantName: name,
  }));

/**
 * The dishes that are named in a text, in that order. Genie writes a name and a price, such as
 * "Masala Dosa for ₹272", so the price tells which size and which kitchen is meant.
 */
export function namedDishes(text: string, dishes: BoardDish[]): BoardDish[] {
  const parts = text.split(/₹\s?(\d[\d,]*)/); // Words, price, words, price, words.
  const named = new Set<BoardDish>();
  for (let i = 1; i < parts.length; i += 2) {
    const price = Number(parts[i]!.replaceAll(",", ""));
    const samePrice = dishes.filter((dish) => dish.price === price);
    const [before, after] = [parts[i - 1]!.toLowerCase(), parts[i + 1]!.toLowerCase()];
    const inWords = (words: string) => samePrice.filter((dish) => fitIn(words, dish) > 0);
    const words = [before, after].find((part) => inWords(part).length > 0) ?? "";
    const isKitchen = ({ restaurantName }: BoardDish) => (before + after).includes(restaurantName.toLowerCase());
    // "Mysore Masala Dosa" also contains "Masala Dosa", so the longest name is the right one.
    const [dish] = inWords(words).toSorted(
      (a, b) => Number(isKitchen(b)) - Number(isKitchen(a)) || fitIn(words, b) - fitIn(words, a),
    );
    // In another script the name looks different. A price that only one dish has is enough.
    const isOnly = samePrice.length === 1 && !/\p{Script=Latin}/u.test(before);
    const match = dish ?? (isOnly ? samePrice[0] : undefined);
    if (match) named.add(match);
  }
  return [...named];
}

/** How well a dish's name fits the words. The size may be missing, but the full name fits better. */
function fitIn(words: string, { name }: BoardDish): number {
  const { base } = splitSize(name);
  if (words.includes(name.toLowerCase())) return name.length + 0.5;
  return words.includes(base.toLowerCase()) ? base.length : 0;
}
