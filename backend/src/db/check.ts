import { asc, count } from "drizzle-orm";
import { isDeepStrictEqual } from "node:util";
import { env } from "../env.js";
import { db, pool } from "./client.js";
import { loadDataset } from "./dataset.js";
import { dishes, orders, restaurants, users } from "./schema.js";

/**
 * Says whether the database is ready: npm run db:check
 * It compares every restaurant and dish with the contest's files. It changes nothing.
 */
function compare<T extends { id: string }>(name: string, expected: T[], stored: T[]): boolean {
  const byId = new Map(stored.map((row) => [row.id, row]));
  const wrong = expected.filter((row) => !isDeepStrictEqual(byId.get(row.id), row));
  const extra = stored.length - (expected.length - expected.filter((row) => !byId.has(row.id)).length);
  const good = wrong.length === 0 && extra === 0;
  console.log(
    good
      ? `ok      ${name}: ${stored.length}, all the same as in data/`
      : `WRONG   ${name}: ${wrong.length} missing or different, ${extra} not in data/`,
  );
  return good;
}

try {
  console.log(`Database ${new URL(env.DATABASE_URL).host}`); // Never print the whole address: it has the password.
  const data = await loadDataset();
  const good = [
    compare("restaurants", data.restaurants, await db.select().from(restaurants).orderBy(asc(restaurants.id))),
    compare("dishes", data.dishes, await db.select().from(dishes).orderBy(asc(dishes.id))),
  ].every(Boolean);
  const [[userCount], [orderCount]] = await Promise.all([
    db.select({ value: count() }).from(users),
    db.select({ value: count() }).from(orders),
  ]);
  console.log(`        users: ${userCount!.value}, orders: ${orderCount!.value}`);
  console.log(good ? "The database is ready." : "Run npm run db:setup to repair it.");
  process.exitCode = good ? 0 : 1;
} catch (error) {
  // Drizzle puts the real reason in `cause`.
  const { message, cause } = error as Error;
  console.error(`The database does not work: ${cause instanceof Error ? cause.message || (cause as any).code : message}`);
  console.error("Is DATABASE_URL in backend/.env right? For a new database, run npm run db:setup.");
  process.exitCode = 1;
} finally {
  await pool.end();
}
