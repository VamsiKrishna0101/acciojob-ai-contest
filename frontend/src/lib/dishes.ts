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
