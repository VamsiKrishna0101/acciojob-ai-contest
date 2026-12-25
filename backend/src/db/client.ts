import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import { env } from "../env.js";
import * as schema from "./schema.js";

export const pool = new pg.Pool({ connectionString: env.DATABASE_URL });
// Without this, a dropped idle connection would crash the process.
pool.on("error", (error) => console.error("Idle database connection failed:", error.message));

export const db = drizzle(pool, { schema, casing: "snake_case" });

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
/** Repositories accept either, so a service can group queries in one transaction. */
export type DbClient = typeof db | Transaction;
