import { z } from "zod";

try {
  process.loadEnvFile();
} catch {
  // No .env file: use the real environment (this is the case when deployed).
}

const envSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  PORT: z.coerce.number().int().positive().default(4000),
  /** How long the simulator keeps an order in each status. */
  ORDER_STEP_SECONDS: z.coerce.number().positive().default(30),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  // Print names and reasons only, never the values.
  throw new Error(`Invalid environment variables:\n${z.prettifyError(parsed.error)}`);
}

export const env = parsed.data;
