import { z } from "zod";
import { CITIES, CITY_CENTRES, distanceKm, type City } from "../catalog/eta.js";
import { normalizeAllergens } from "../policy/policy.service.js";
import { DIETS, type Allergen, type Diet } from "../policy/policy.types.js";

const CITY_ALIASES: Record<string, City> = { bangalore: "Bengaluru", "new delhi": "Delhi", bombay: "Mumbai", madras: "Chennai" };
const DIET_ALIASES: Record<string, Diet> = { vegetarian: "veg", nonvegetarian: "nonveg" };
const MAX_KM_FROM_CENTRE = 50;

export const citySchema = z.preprocess((value) => {
  if (typeof value !== "string") return value;
  const name = value.trim().toLowerCase();
  return CITIES.find((city) => city.toLowerCase() === name) ?? CITY_ALIASES[name] ?? value;
}, z.enum(CITIES));

/** Accepts "Non-Veg" as well as "nonveg". */
export const dietSchema = z.preprocess((value) => {
  if (typeof value !== "string") return value;
  const name = value.toLowerCase().replace(/[^a-z]/g, "");
  return DIET_ALIASES[name] ?? name;
}, z.enum(DIETS));

/** Rejects allergens we don't know, because ignoring one would be unsafe. */
export const allergensSchema = z
  .array(z.string().max(50))
  .max(20)
  .transform((words, ctx): Allergen[] => {
    const { allergens, unknown } = normalizeAllergens(words);
    if (unknown.length > 0) {
      ctx.addIssue({ code: "custom", message: `Unknown allergens: ${unknown.join(", ")}` });
      return z.NEVER;
    }
    return allergens;
  });

export const rupeesSchema = z.number().int().positive().max(1_000_000);

export const profileSchema = z
  .object({
    name: z.string().trim().max(50).nullish().transform((name) => name || null),
    diet: dietSchema,
    allergens: allergensSchema.default([]),
    budget: rupeesSchema.nullish().transform((budget) => budget ?? null),
    city: citySchema,
    address: z.string().trim().min(5).max(300),
    /** Optional map position. Without it we use the city centre. */
    location: z.object({ lat: z.number(), lng: z.number() }).optional(),
  })
  .transform(({ location, ...profile }, ctx) => {
    const centre = CITY_CENTRES[profile.city];
    const position = location ?? centre;
    if (distanceKm(position, centre) > MAX_KM_FROM_CENTRE) {
      ctx.addIssue({ code: "custom", path: ["location"], message: `Not in ${profile.city}` });
      return z.NEVER;
    }
    return { ...profile, lat: position.lat, lng: position.lng };
  });

export type ProfileInput = z.output<typeof profileSchema>;
export type Profile = Omit<ProfileInput, "city"> & { city: string };
