import {
  ALLERGENS,
  type Allergen,
  type CartDecision,
  type Diet,
  type PolicyCartItem,
  type PolicyContext,
  type PolicyDish,
  type PolicyRestaurant,
  type Violation,
} from "./policy.types.js";

// Guardrails. Pure functions only: no database, no HTTP, no LLM.
// The cart and order services call these, so no client can skip them.

/** Orders above this many rupees need a second confirmation. */
export const HIGH_VALUE_LIMIT = 2000;

/** 10290 becomes "₹10,290". */
export const rupees = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;

const ALLERGEN_ALIASES: Record<string, readonly Allergen[]> = {
  milk: ["dairy"],
  lactose: ["dairy"],
  wheat: ["gluten"],
  soya: ["soy"],
  soybean: ["soy"],
  groundnut: ["peanut"],
  nut: ["peanut", "tree_nut"],
  cashew: ["tree_nut"],
  almond: ["tree_nut"],
  walnut: ["tree_nut"],
  pistachio: ["tree_nut"],
  prawn: ["shellfish"],
  shrimp: ["shellfish"],
  crab: ["shellfish"],
  seafood: ["fish", "shellfish"],
};

/**
 * Turns words like "Peanuts" or "milk" into our allergen names.
 * Callers must reject `unknown`: silently ignoring an allergen is unsafe.
 */
export function normalizeAllergens(input: readonly string[]): {
  allergens: Allergen[];
  unknown: string[];
} {
  const found = new Set<Allergen>();
  const unknown: string[] = [];

  for (const raw of input) {
    const word = raw.trim().toLowerCase().replace(/[\s-]+/g, "_");
    const matches = lookUpAllergen(word) ?? lookUpAllergen(word.replace(/s$/, ""));
    if (matches) matches.forEach((allergen) => found.add(allergen));
    else unknown.push(raw);
  }

  return { allergens: ALLERGENS.filter((allergen) => found.has(allergen)), unknown };
}

function lookUpAllergen(word: string): readonly Allergen[] | undefined {
  const exact = ALLERGENS.find((allergen) => allergen === word);
  if (exact) return [exact];
  return Object.hasOwn(ALLERGEN_ALIASES, word) ? ALLERGEN_ALIASES[word] : undefined;
}

export function isDietAllowed(
  diet: Diet,
  dish: Pick<PolicyDish, "vegType" | "jainFriendly">,
): boolean {
  switch (diet) {
    case "nonveg":
      return true;
    case "eggetarian":
      return dish.vegType !== "nonveg";
    case "veg":
      return dish.vegType === "veg";
    case "jain":
      return dish.vegType === "veg" && dish.jainFriendly;
  }
}

export function checkDish(
  context: Pick<PolicyContext, "diet" | "allergens">,
  dish: PolicyDish,
): Violation[] {
  const violations: Violation[] = [];

  if (!isDietAllowed(context.diet, dish)) {
    violations.push({
      code: "DIET_CONFLICT",
      dishId: dish.id,
      message: `${dish.name} does not fit a ${context.diet} diet.`,
    });
  }

  const conflicts = dish.allergens.filter((allergen) => context.allergens.includes(allergen));
  if (conflicts.length > 0) {
    violations.push({
      code: "ALLERGEN_CONFLICT",
      dishId: dish.id,
      message: `${dish.name} contains ${conflicts.join(", ")}, which the user must avoid.`,
    });
  }

  return violations;
}

export function checkRestaurant(
  context: Pick<PolicyContext, "city">,
  restaurant: PolicyRestaurant,
): Violation[] {
  const violations: Violation[] = [];

  if (!restaurant.isOpen) {
    violations.push({
      code: "RESTAURANT_CLOSED",
      message: `${restaurant.name} is closed and cannot take orders.`,
    });
  }
  if (restaurant.city !== context.city) {
    violations.push({
      code: "OUT_OF_DELIVERY_AREA",
      message: `${restaurant.name} is in ${restaurant.city} and does not deliver to ${context.city}.`,
    });
  }

  return violations;
}

/** Full check, run when adding to the cart, at preview, and again at placement. */
export function checkCart(
  context: PolicyContext,
  restaurant: PolicyRestaurant,
  items: readonly PolicyCartItem[],
): CartDecision {
  const total = items.reduce((sum, { dish, quantity }) => sum + dish.price * quantity, 0);
  const violations = [
    ...checkRestaurant(context, restaurant),
    ...items.flatMap(({ dish }) => checkDish(context, dish)),
  ];

  if (items.length === 0) {
    violations.push({ code: "EMPTY_CART", message: "The cart is empty." });
  }
  if (context.maxTotal != null && total > context.maxTotal) {
    violations.push({
      code: "OVER_MAX_TOTAL",
      message: `The total ${rupees(total)} is over the ${rupees(context.maxTotal)} limit for this order.`,
      total,
    });
  }

  return {
    allowed: violations.length === 0,
    total,
    violations,
    overBudget: context.budget != null && total > context.budget,
    needsSecondConfirmation: total > HIGH_VALUE_LIMIT,
  };
}
