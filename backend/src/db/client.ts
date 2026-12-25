import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import { env } from "../env.js";
import * as schema from "./schema.js";

export const pool = new pg.Pool({ connectionString: env.DATABASE_URL });
// Without this, a dropped idle connection would crash the process.
pool.on("error", (error) => console.error("Idle database connection failed:", error.message));

export const db = drizzle(pool, { schema, casing: "snake_case" });
