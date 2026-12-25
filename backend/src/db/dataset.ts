import { readFile } from "node:fs/promises";
import { z } from "zod";
import { CITIES } from "../catalog/eta.js";
import { ALLERGENS, VEG_TYPES, type Allergen } from "../policy/policy.types.js";

const restaurantSchema = z
  .object({
    id: z.string().regex(/^R\d{3}$/),
    name: z.string().min(1),
    city: z.enum(CITIES),
    cuisine: z.string().min(1),
    description: z.string(),
    lat: z.number(),
    lng: z.number(),
    rating: z.number().min(0).max(5),
    open_hours: z.string(),
    is_open: z.boolean(),
    price_band: z.number().int().min(1).max(4),
  })
  .transform(({ description, open_hours, is_open, price_band, ...rest }) => ({
    ...rest,
    rawDescription: description,
    openHours: open_hours,
    isOpen: is_open,
    priceBand: price_band,
  }));

const dishSchema = z
  .object({
    id: z.string().regex(/^D\d{4}$/),
    restaurant_id: z.string(),
    name: z.string().min(1),
    veg_type: z.enum(VEG_TYPES),
    jain_friendly: z.boolean(),
    // The dataset README says 1 to 5, but 430 dishes use 0 (not spicy).
    spice_level: z.number().int().min(0).max(5),
    allergens: z.array(z.enum(ALLERGENS)),
    price: z.number().int().positive(),
    prep_minutes: z.number().int().positive(),
    rating: z.number().min(0).max(5),
  })
  .transform((dish) => ({
    id: dish.id,
    restaurantId: dish.restaurant_id,
    name: dish.name,
    vegType: dish.veg_type,
    jainFriendly: dish.jain_friendly,
    spiceLevel: dish.spice_level,
    allergens: withFishTag(dish.name, dish.allergens),
    price: dish.price,
    prepMinutes: dish.prep_minutes,
    rating: dish.rating,
  }));

/** The dataset does not tag fish, so "Fish Fry" would look safe to a fish-allergic user. */
function withFishTag(name: string, allergens: Allergen[]): Allergen[] {
  return /\bfish\b/i.test(name) && !allergens.includes("fish") ? [...allergens, "fish"] : allergens;
}

async function readJson(file: string): Promise<unknown> {
  return JSON.parse(await readFile(new URL(`../../data/${file}`, import.meta.url), "utf8"));
}

/** Reads and validates the dataset. Throws if any row is malformed. */
export async function loadDataset() {
  const [restaurants, dishes] = await Promise.all([
    readJson("restaurants.json").then((json) => z.array(restaurantSchema).parse(json)),
    readJson("dishes.json").then((json) => z.array(dishSchema).parse(json)),
  ]);
  return { restaurants, dishes };
}
