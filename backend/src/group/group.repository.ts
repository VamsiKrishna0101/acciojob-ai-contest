import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";
import { db, type DbClient } from "../db/client.js";
import { dishes, groupItems, groupLinks } from "../db/schema.js";
import type { GuestAddition, GuestItem } from "./group.types.js";

const isActive = and(isNull(groupLinks.closedAt), gt(groupLinks.expiresAt, sql`now()`));

export async function createLink(link: typeof groupLinks.$inferInsert) {
  await db.insert(groupLinks).values(link);
}

export async function findLinkByHost(hostId: string) {
  const [link] = await db
    .select()
    .from(groupLinks)
    .where(and(eq(groupLinks.hostId, hostId), isActive))
    .orderBy(desc(groupLinks.createdAt))
    .limit(1);
  return link;
}

export async function findLinkByCode(code: string) {
  const [link] = await db.select().from(groupLinks).where(and(eq(groupLinks.code, code), isActive));
  return link;
}

export async function closeLinks(hostId: string, tx: DbClient) {
  await tx.update(groupLinks).set({ closedAt: sql`now()` }).where(and(eq(groupLinks.hostId, hostId), isNull(groupLinks.closedAt)));
}

export async function addGuestItem(linkId: string, item: GuestItem) {
  await db.insert(groupItems).values({ linkId, ...item });
}

export function findGuestItems(linkId: string): Promise<GuestAddition[]> {
  return db
    .select({ guestName: groupItems.guestName, dishName: dishes.name, quantity: groupItems.quantity })
    .from(groupItems)
    .innerJoin(dishes, eq(groupItems.dishId, dishes.id))
    .where(eq(groupItems.linkId, linkId))
    .orderBy(groupItems.createdAt);
}
