import { and, eq } from "drizzle-orm";
import { db, type DbClient } from "../db/client.js";
import { cartItems, carts } from "../db/schema.js";
import type { Allergen } from "../policy/policy.types.js";

/**
 * Returns the user's cart, creating it if needed. The row stays locked until the
 * transaction ends, so two requests can't change or order the same cart at once.
 */
export async function lockCart(userId: string, tx: DbClient) {
  await tx.insert(carts).values({ userId }).onConflictDoNothing({ target: carts.userId });
  const [cart] = await tx.select().from(carts).where(eq(carts.userId, userId)).for("update");
  return cart!;
}

export async function findCart(userId: string, client: DbClient = db) {
  const [cart] = await client.select().from(carts).where(eq(carts.userId, userId));
  return cart;
}

export function findItems(cartId: string, client: DbClient = db) {
  return client
    .select({ dishId: cartItems.dishId, quantity: cartItems.quantity })
    .from(cartItems)
    .where(eq(cartItems.cartId, cartId))
    .orderBy(cartItems.dishId);
}

export async function updateCart(
  cartId: string,
  changes: { restaurantId?: string | null; avoidAllergens?: Allergen[]; maxTotal?: number | null },
  tx: DbClient,
) {
  await tx.update(carts).set({ ...changes, updatedAt: new Date() }).where(eq(carts.id, cartId));
}

export async function setItem(cartId: string, dishId: string, quantity: number, tx: DbClient) {
  if (quantity === 0) {
    await tx.delete(cartItems).where(and(eq(cartItems.cartId, cartId), eq(cartItems.dishId, dishId)));
    return;
  }
  await tx
    .insert(cartItems)
    .values({ cartId, dishId, quantity })
    .onConflictDoUpdate({ target: [cartItems.cartId, cartItems.dishId], set: { quantity } });
}

export async function removeAllItems(cartId: string, tx: DbClient) {
  await tx.delete(cartItems).where(eq(cartItems.cartId, cartId));
}
