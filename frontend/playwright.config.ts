import { defineConfig, devices } from "@playwright/test";

/**
 * Starts everything it needs: a scripted LLM, a stand-in for Sarvam, the backend and this web app.
 * Needs a migrated and seeded database in TEST_DATABASE_URL, and `npm run build`.
 */
const DATABASE_URL = process.env.TEST_DATABASE_URL ?? "postgres://postgres:postgres@localhost:5432/twiggy_test";
const env = { NO_PROXY: "localhost,127.0.0.1", no_proxy: "localhost,127.0.0.1" };

export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  workers: 3,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: "list",
  use: {
    baseURL: "http://localhost:3100",
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
    trace: "off",
  },
  projects: [
    { name: "laptop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] }, grep: /@phone/ },
  ],
  webServer: [
    {
      command: "npm run fake-llm",
      cwd: "../backend",
      url: "http://127.0.0.1:4110",
      env: { ...env, FAKE_LLM_PORT: "4110" },
    },
    {
      command: "npm run fake-sarvam",
      cwd: "../backend",
      url: "http://127.0.0.1:4120",
      env: { ...env, FAKE_SARVAM_PORT: "4120" },
    },
    {
      command: "npx tsx src/server.ts",
      cwd: "../backend",
      url: "http://127.0.0.1:4100/health",
      env: {
        ...env,
        DATABASE_URL,
        PORT: "4100",
        LLM_API_KEY: "fake",
        LLM_BASE_URL: "http://127.0.0.1:4110",
        LLM_MODELS: "fake-model",
        SARVAM_API_KEY: "fake",
        SARVAM_BASE_URL: "http://127.0.0.1:4120",
        ORDER_STEP_SECONDS: "4", // An order can be cancelled for two steps. A slow computer needs that long to do it.
      },
    },
    {
      command: "npx next start -p 3100",
      url: "http://localhost:3100/login",
      env: { ...env, BACKEND_URL: "http://127.0.0.1:4100", ALLOW_HTTP_COOKIES: "1" },
    },
  ],
});
