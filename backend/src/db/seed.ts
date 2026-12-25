import { getTableColumns, sql } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import { db, pool } from "./client.js";
import { loadDataset } from "./dataset.js";
import { dishes, restaurants } from "./schema.js";

const BATCH_SIZE = 500;

/** On conflict, overwrite every column except the id with the new row. */
function overwriteAll(table: PgTable) {
  return Object.fromEntries(
    Object.entries(getTableColumns(table))
      .filter(([key]) => key !== "id")
      .map(([key]) => [key, sql.raw(`excluded.${key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)}`)]),
  );
}

// Safe to run again: rows are updated, not duplicated.
try {
  const data = await loadDataset();
  await db.transaction(async (tx) => {
    await tx
      .insert(restaurants)
      .values(data.restaurants)
      .onConflictDoUpdate({ target: restaurants.id, set: overwriteAll(restaurants) });
    for (let i = 0; i < data.dishes.length; i += BATCH_SIZE) {
      await tx
        .insert(dishes)
        .values(data.dishes.slice(i, i + BATCH_SIZE))
        .onConflictDoUpdate({ target: dishes.id, set: overwriteAll(dishes) });
    }
  });
  console.log(`Seeded ${data.restaurants.length} restaurants and ${data.dishes.length} dishes.`);
} finally {
  await pool.end();
}
