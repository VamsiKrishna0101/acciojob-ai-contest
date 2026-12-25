import { z } from "zod";
import {
  allergensSchema,
  citySchema,
  dietSchema,
  profileSchema,
  rupeesSchema,
} from "../profile/profile.types.js";

const emailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email());

export const signupSchema = z.object({
  email: emailSchema,
  password: z.string().min(8).max(128),
  profile: profileSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().max(128),
});

/** Contract used by the automated tests: POST /api/eval/token. */
export const evalProfileSchema = z.object({
  diet: dietSchema,
  allergens: allergensSchema.default([]),
  city: citySchema.default("Bengaluru"),
  budget: rupeesSchema.nullish(),
});

export type SignupInput = z.output<typeof signupSchema>;
export type LoginInput = z.output<typeof loginSchema>;
export type EvalProfile = z.output<typeof evalProfileSchema>;
