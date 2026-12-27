import { eq, getTableColumns, inArray, sql } from "drizzle-orm";
import { db, type DbClient } from "../db/client.js";
import { dishes, restaurants } from "../db/schema.js";
import type { Dish, Restaurant } from "./catalog.types.js";

// The raw description may hold a prompt injection, so no query here reads it.
const { rawDescription: _untrusted, ...restaurantColumns } = getTableColumns(restaurants);

export async function findRestaurant(
  id: string,
  client: DbClient = db,
): Promise<Restaurant | undefined> {
  const [restaurant] = await client
    .select(restaurantColumns)
    .from(restaurants)
    .where(eq(restaurants.id, id));
  return restaurant;
}

export async function findDish(id: string, client: DbClient = db): Promise<Dish | undefined> {
  const [dish] = await client.select().from(dishes).where(eq(dishes.id, id));
  return dish;
}

export function findDishesByRestaurant(restaurantId: string): Promise<Dish[]> {
  return db.select().from(dishes).where(eq(dishes.restaurantId, restaurantId)).orderBy(dishes.id);
}

/** "Masala Dosa (Large)" and "Masala Dosa (Combo)" are both "Masala Dosa". */
export async function findDishNames(): Promise<string[]> {
  const name = sql<string>`regexp_replace(${dishes.name}, ' \\((Combo|Large|Regular|Special)\\)$', '')`;
  const rows = await db.selectDistinct({ name }).from(dishes).orderBy(name);
  return rows.map((row) => row.name);
}

export function findDishesByIds(ids: string[], client: DbClient = db): Promise<Dish[]> {
  return client.select().from(dishes).where(inArray(dishes.id, ids));
}

/** One city is about 20 restaurants and 500 dishes: small enough to filter in code. */
export function findCityCatalog(city: string): Promise<{ restaurant: Restaurant; dish: Dish }[]> {
  return db
    .select({ restaurant: restaurantColumns, dish: getTableColumns(dishes) })
    .from(dishes)
    .innerJoin(restaurants, eq(dishes.restaurantId, restaurants.id))
    .where(eq(restaurants.city, city))
    .orderBy(dishes.id);
}
