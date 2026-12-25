import { z } from "zod";
import { AppError } from "./errors.js";

/** Checks untrusted input against a schema. Bad input becomes a 400 response. */
export function validate<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new AppError(400, "VALIDATION_ERROR", z.prettifyError(result.error));
  }
  return result.data;
}
