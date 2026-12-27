import { z } from "zod";

try {
  process.loadEnvFile();
} catch {
  // No .env file: use the real environment (this is the case when deployed).
}

const envSchema = z.object({
  DATABASE_URL: z
    .url({ protocol: /^postgres(ql)?$/ })
    // Neon's address says "require". The driver already checks the certificate then, but warns about the word.
    .transform((url) => url.replace("sslmode=require", "sslmode=verify-full")),
  PORT: z.coerce.number().int().positive().default(4000),
  /** Where Genie finds our MCP server. By default, this same process. */
  MCP_URL: z.url().optional(),
  /** Any OpenAI-compatible API: Gemini (default), Groq, OpenRouter... */
  LLM_BASE_URL: z.url().default("https://generativelanguage.googleapis.com/v1beta/openai"),
  LLM_API_KEY: z.string().optional(),
  /** Tried in order: if one is overloaded, the next one answers. */
  LLM_MODELS: z
    .string()
    .default("gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-2.5-flash")
    .transform((text) => text.split(",").map((name) => name.trim()).filter(Boolean)),
  /** Genie's voice: https://dashboard.sarvam.ai. Without it, the web app uses the browser's voice. */
  SARVAM_API_KEY: z.string().trim().optional(),
  SARVAM_BASE_URL: z.url().default("https://api.sarvam.ai"),
  /** How long the simulator keeps an order in each status. */
  ORDER_STEP_SECONDS: z.coerce.number().positive().default(30),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  // Print names and reasons only, never the values.
  throw new Error(`Invalid environment variables:\n${z.prettifyError(parsed.error)}`);
}

export const env = parsed.data;
