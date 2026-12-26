export const DIETS = ["veg", "jain", "eggetarian", "nonveg"] as const;
export type Diet = (typeof DIETS)[number];

export const VEG_TYPES = ["veg", "egg", "nonveg"] as const;
export type VegType = (typeof VEG_TYPES)[number];

// The first seven come from the dataset. "fish" is ours: the dataset has fish
// dishes but does not tag them, so the seed adds the tag.
export const ALLERGENS = [
  "dairy",
  "gluten",
  "soy",
  "peanut",
  "tree_nut",
  "egg",
  "shellfish",
  "fish",
] as const;
export type Allergen = (typeof ALLERGENS)[number];

/** What we must respect for this user and this cart. */
export interface PolicyContext {
  diet: Diet;
  /** Profile allergens plus any the user mentioned in chat. */
  allergens: readonly Allergen[];
  city: string;
  /** Default budget from the profile. Going over it warns. */
  budget?: number | null;
  /** Limit the user stated for this order. Going over it blocks. */
  maxTotal?: number | null;
}

export interface PolicyDish {
  id: string;
  name: string;
  vegType: VegType;
  jainFriendly: boolean;
  allergens: readonly Allergen[];
  price: number;
}

export interface PolicyRestaurant {
  id: string;
  name: string;
  city: string;
  isOpen: boolean;
}

export interface PolicyCartItem {
  dish: PolicyDish;
  quantity: number;
}

export type ViolationCode =
  | "DIET_CONFLICT"
  | "ALLERGEN_CONFLICT"
  | "RESTAURANT_CLOSED"
  | "OUT_OF_DELIVERY_AREA"
  | "OVER_MAX_TOTAL"
  | "EMPTY_CART";

export interface Violation {
  code: ViolationCode;
  message: string;
  dishId?: string;
  /** Set for OVER_MAX_TOTAL: the total that was refused. */
  total?: number;
}

export interface CartDecision {
  allowed: boolean;
  total: number;
  violations: Violation[];
  overBudget: boolean;
  /** True above HIGH_VALUE_LIMIT: the user must confirm twice. */
  needsSecondConfirmation: boolean;
}
