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
