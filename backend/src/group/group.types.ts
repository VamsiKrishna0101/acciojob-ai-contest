import { z } from "zod";
import type { CartView } from "../cart/cart.types.js";
import type { Menu } from "../catalog/catalog.types.js";

export const guestItemSchema = z.object({
  guestName: z.string().trim().min(1).max(30),
  dishId: z.string().max(20),
  quantity: z.number().int().min(1).max(5).default(1),
});
export type GuestItem = z.output<typeof guestItemSchema>;

export interface GroupLink {
  code: string;
  expiresAt: Date;
}

export interface GuestAddition {
  guestName: string;
  dishName: string;
  quantity: number;
}

/** What a guest sees. No address, email or order history of the host. */
export interface GroupView {
  hostName: string;
  hostDiet: string;
  hostAllergens: string[];
  /** Null until the host has picked a restaurant by adding a first dish. */
  restaurant: { id: string; name: string; cuisine: string } | null;
  dishes: Pick<Menu["dishes"][number], "id" | "name" | "price" | "vegType" | "spiceLevel" | "rating" | "allergens">[];
  cart: Pick<CartView, "items" | "total" | "maxTotal">;
  additions: GuestAddition[];
}
