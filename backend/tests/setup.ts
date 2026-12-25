import { execSync } from "node:child_process";

/**
 * Integration tests write to the database, so they only ever use TEST_DATABASE_URL,
 * never the DATABASE_URL in .env. Without it, they are skipped.
 */
export default function setup() {
  const url = process.env.TEST_DATABASE_URL;
  process.env.DATABASE_URL = url ?? "postgres://unused@127.0.0.1:1/unused";
  if (!url) {
    console.warn("\nTEST_DATABASE_URL is not set: SKIPPING the integration tests.\n");
    return;
  }
  execSync("npm run -s db:migrate && npm run -s db:seed", { stdio: ["ignore", "ignore", "inherit"] });
}
