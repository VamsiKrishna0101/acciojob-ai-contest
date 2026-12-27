export interface ReasonsFor {
  budget: number | null;
  /** Dishes they ordered before. */
  orderedIds: string[];
}

const HIGHLY_RATED = 4.5;
const VERY_SPICY = 4;
const MILD = 1;

/**
 * Adds to every dish found the reasons why it could suit the user. A model that compares
 * 25 dishes itself gets some of them wrong, so code compares and Genie only finds the words.
 */
export function addReasons(result: any, { budget, orderedIds }: ReasonsFor): void {
  const restaurants: any[] = result?.no_match?.alternatives ?? result?.restaurants ?? [];
  for (const restaurant of restaurants) restaurant.dishes = withoutTwins(restaurant.dishes);
  const dishes = restaurants.flatMap((restaurant) => restaurant.dishes);
  // Only one dish gets each of these, so the reasons differ from dish to dish.
  const lowest = (value: (dish: any) => number) => dishes.toSorted((a, b) => value(a) - value(b))[0];
  const fastest = lowest((dish) => dish.eta_minutes);
  const cheapest = lowest((dish) => dish.price);
  const bestRated = lowest((dish) => -dish.rating);
  for (const dish of dishes) {
    dish.reasons = [
      orderedIds.includes(dish.id) && "ordered_before",
      dish === fastest && "fastest",
      dish === bestRated && "best_rated",
      dish === cheapest && "cheapest",
      dish.spice_level >= VERY_SPICY && "very_spicy",
      dish.spice_level <= MILD && "mild",
      dish.rating >= HIGHLY_RATED && dish !== bestRated && "highly_rated",
      budget !== null && dish.price <= budget && "in_budget",
    ].filter((reason) => typeof reason === "string");
  }
}

/**
 * Some kitchens list a dish twice, with the same name and price but another rating and time.
 * Nobody could tell which one Genie means, so only the first stays, which suits the search best.
 */
const withoutTwins = (dishes: any[]) =>
  dishes.filter(({ name, price }, index) => dishes.findIndex((d) => d.name === name && d.price === price) === index);
