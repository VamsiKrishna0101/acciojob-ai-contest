import { z } from "zod";
import type { Dish, Restaurant } from "../catalog/catalog.types.js";
import type { Allergen, CartDecision, Violation } from "../policy/policy.types.js";
import { allergensSchema, rupeesSchema } from "../profile/profile.types.js";

export const MAX_QUANTITY = 50;

const limitFields = {
  /** Allergens mentioned in chat. Kept for the whole cart. */
  avoidAllergens: allergensSchema.optional(),
  /** "Under ₹300". Send a new number to change it, or null to remove it. */
  maxTotal: rupeesSchema.nullable().optional(),
};

export const addItemSchema = z.object({
  dishId: z.string().max(20),
  quantity: z.number().int().min(1).max(MAX_QUANTITY).default(1),
  /** Needed to switch restaurants, because it empties the current cart. */
  replaceCart: z.boolean().default(false),
  ...limitFields,
});

export const setItemSchema = z.object({
  /** 0 removes the dish. */
  quantity: z.number().int().min(0).max(MAX_QUANTITY),
  ...limitFields,
});

export interface CartLimits {
  avoidAllergens?: Allergen[];
  maxTotal?: number | null;
}

export interface CartChange extends CartLimits {
  dishId: string;
  quantity: number;
  /** "add" increases the quantity, "set" replaces it. */
  mode: "add" | "set";
  replaceCart?: boolean;
}

/** Everything needed to judge a cart or turn it into an order. */
export interface CartState {
  restaurant: Restaurant;
  items: { dish: Dish; quantity: number }[];
  decision: CartDecision;
  etaMinutes: number;
  address: string;
  /** Changes whenever anything the user agreed to changes. */
  hash: string;
}

export interface CartView {
  restaurant: { id: string; name: string } | null;
  items: { dishId: string; name: string; quantity: number; unitPrice: number; lineTotal: number }[];
  total: number;
  etaMinutes: number | null;
  avoidAllergens: Allergen[];
  maxTotal: number | null;
  /** Problems that block ordering, for example after a profile change. */
  problems: Violation[];
  warnings: string[];
  needsSecondConfirmation: boolean;
}
