import { and, count, desc, eq, inArray, lte, ne, sql } from "drizzle-orm";
import { db, type DbClient } from "../db/client.js";
import { dishes, orderEvents, orderItems, orderPreviews, orders, restaurants } from "../db/schema.js";
import type { OrderStatus } from "./orders.types.js";

// ---------- Previews ----------

export async function createPreview(preview: typeof orderPreviews.$inferInsert, tx: DbClient) {
  const [row] = await tx.insert(orderPreviews).values(preview).returning();
  return row!;
}

/** Filters by user, so another user's confirmation id looks like an unknown one. */
export async function lockPreview(id: string, userId: string, tx: DbClient) {
  const [preview] = await tx
    .select()
    .from(orderPreviews)
    .where(and(eq(orderPreviews.id, id), eq(orderPreviews.userId, userId)))
    .for("update");
  return preview;
}

export async function consumePreview(id: string, tx: DbClient) {
  await tx.update(orderPreviews).set({ consumedAt: new Date() }).where(eq(orderPreviews.id, id));
}

// ---------- Orders ----------

export async function createOrder(
  order: typeof orders.$inferInsert,
  items: Omit<typeof orderItems.$inferInsert, "orderId">[],
  tx: DbClient,
): Promise<string> {
  const [row] = await tx.insert(orders).values(order).returning({ id: orders.id });
  const orderId = row!.id;
  await tx.insert(orderItems).values(items.map((item) => ({ ...item, orderId })));
  await addEvent(orderId, "PLACED", new Date(), tx);
  return orderId;
}

export async function addEvent(orderId: string, status: OrderStatus, at: Date, tx: DbClient) {
  await tx.insert(orderEvents).values({ orderId, status, createdAt: at });
}

/** The user's orders, newest first. */
export async function findOrders(userId: string, options: { id?: string; limit: number }) {
  const rows = await db
    .select({ order: orders, restaurantName: restaurants.name })
    .from(orders)
    .innerJoin(restaurants, eq(orders.restaurantId, restaurants.id))
    .where(and(eq(orders.userId, userId), options.id ? eq(orders.id, options.id) : undefined))
    .orderBy(desc(orders.createdAt))
    .limit(options.limit);
  if (rows.length === 0) return [];

  const ids = rows.map(({ order }) => order.id);
  const [items, events] = await Promise.all([
    db.select().from(orderItems).where(inArray(orderItems.orderId, ids)).orderBy(orderItems.dishId),
    db.select().from(orderEvents).where(inArray(orderEvents.orderId, ids)).orderBy(orderEvents.createdAt),
  ]);
  return rows.map((row) => ({
    ...row,
    items: items.filter((item) => item.orderId === row.order.id),
    events: events.filter((event) => event.orderId === row.order.id),
  }));
}

/** The dishes this user orders most, with the restaurant they come from. */
export function findFavourites(userId: string, limit: number) {
  const timesOrdered = count();
  return db
    .select({
      dishId: dishes.id,
      dishName: dishes.name,
      price: dishes.price,
      restaurantId: restaurants.id,
      restaurantName: restaurants.name,
      timesOrdered,
    })
    .from(orderItems)
    .innerJoin(orders, eq(orderItems.orderId, orders.id))
    .innerJoin(dishes, eq(orderItems.dishId, dishes.id))
    .innerJoin(restaurants, eq(dishes.restaurantId, restaurants.id))
    .where(and(eq(orders.userId, userId), ne(orders.status, "CANCELLED"), eq(restaurants.isOpen, true)))
    .groupBy(dishes.id, restaurants.id)
    .orderBy(desc(timesOrdered), desc(sql`max(${orders.createdAt})`))
    .limit(limit);
}

/** Checks the status in the same statement, so it can't race with the simulator. */
export async function cancelOrder(id: string, userId: string, allowed: OrderStatus[], tx: DbClient) {
  const cancelled = await tx
    .update(orders)
    .set({ status: "CANCELLED", nextStatusAt: null })
    .where(and(eq(orders.id, id), eq(orders.userId, userId), inArray(orders.status, allowed)))
    .returning({ id: orders.id });
  return cancelled.length > 0;
}

// ---------- Simulator ----------

/** Skips rows locked elsewhere, so two server instances never move the same order. */
export function lockDueOrders(limit: number, tx: DbClient) {
  return tx
    .select({ id: orders.id, userId: orders.userId, status: orders.status, dueAt: orders.nextStatusAt })
    .from(orders)
    .where(lte(orders.nextStatusAt, sql`now()`))
    .orderBy(orders.nextStatusAt)
    .limit(limit)
    .for("update", { skipLocked: true });
}

export async function updateStatus(id: string, status: OrderStatus, nextStatusAt: Date | null, tx: DbClient) {
  await tx.update(orders).set({ status, nextStatusAt }).where(eq(orders.id, id));
}
