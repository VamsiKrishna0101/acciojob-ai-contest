import { defineConfig } from "drizzle-kit";
import { toDatabaseUrl } from "./src/db/address.js";

try {
  process.loadEnvFile();
} catch {
  // No .env file: use the real environment.
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./src/db/migrations",
  casing: "snake_case",
  dbCredentials: { url: toDatabaseUrl(process.env.DATABASE_URL ?? "") },
});
