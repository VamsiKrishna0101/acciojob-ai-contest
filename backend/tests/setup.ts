import { execSync } from "node:child_process";
import { startFakeLlm } from "./fake-llm.js";

/**
 * Integration tests write to the database, so they only ever use TEST_DATABASE_URL,
 * never the DATABASE_URL in .env. Without it, they are skipped. They also never call
 * a real LLM.
 */
export default async function setup() {
  const llm = await startFakeLlm();
  process.env.LLM_BASE_URL = llm.url;
  process.env.LLM_API_KEY = "fake";
  process.env.LLM_MODELS = "overloaded-model,fake-model";

  const url = process.env.TEST_DATABASE_URL;
  process.env.DATABASE_URL = url ?? "postgres://unused@127.0.0.1:1/unused";
  if (url) {
    execSync("npm run -s db:migrate && npm run -s db:seed", { stdio: ["ignore", "ignore", "inherit"] });
  } else {
    console.warn("\nTEST_DATABASE_URL is not set: SKIPPING the integration tests.\n");
  }
  return llm.close;
}
