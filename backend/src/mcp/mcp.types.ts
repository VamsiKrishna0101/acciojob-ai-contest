import { z } from "zod";
import { MAX_QUANTITY } from "../cart/cart.types.js";
import { SORT_OPTIONS } from "../catalog/catalog.types.js";
import { orderStatusEnum } from "../db/schema.js";
import { ALLERGENS, VEG_TYPES } from "../policy/policy.types.js";

// Tool inputs and outputs. The SDK turns these into the JSON Schema that AI
// clients read, so the descriptions here are instructions for the model.

const allergenWords = z.array(z.string().max(50)).max(20);
const spice = z.number().int().min(0).max(5);
const confirmationId = z.string().max(100);

// ---------- Inputs ----------

export const searchInput = z.object({
  query: z
    .string()
    .max(200)
    .optional()
    .describe('Dish or restaurant name, e.g. "paneer biryani". Leave out words like spicy, cheap or veg: use the filters.'),
  cuisine: z
    .string()
    .max(50)
    .optional()
    .describe("Biryani, Chinese, Desserts, Healthy, North Indian, Seafood, South Indian or Street Food."),
  veg_only: z.boolean().optional(),
  max_price: z.number().positive().optional().describe("Highest price of one dish, in rupees."),
  min_rating: z.number().min(0).max(5).optional().describe("Lowest restaurant rating."),
  max_eta_minutes: z.number().positive().optional().describe("Must arrive within this many minutes."),
  min_spice: spice.optional().describe("0 is not spicy, 5 is hottest. Use 4 for a spicy dish."),
  max_spice: spice.optional().describe("Use 2 for a mild dish."),
  exclude_allergens: allergenWords
    .optional()
    .describe("Extra allergens the user mentioned. Those in their profile always apply."),
  sort_by: z.enum(SORT_OPTIONS).optional().describe("Default: rating."),
  limit: z.number().int().min(1).max(20).optional().describe("Number of restaurants. Default: 5."),
});

export const menuInput = z.object({
  restaurant_id: z.string().max(20).describe("For example R001."),
});

export const addToCartInput = z.object({
  dish_id: z.string().max(20).describe("For example D0001."),
  quantity: z.number().int().min(0).max(MAX_QUANTITY).default(1),
  mode: z
    .enum(["add", "set"])
    .default("add")
    .describe('"add" increases the quantity. "set" replaces it: use it for "make it two", or with quantity 0 to remove the dish.'),
  avoid_allergens: allergenWords
    .optional()
    .describe("Allergens the user mentioned. Remembered for the whole cart."),
  max_total: z
    .number()
    .int()
    .positive()
    .max(1_000_000)
    .nullable()
    .optional()
    .describe('Limit the user gave for the whole order, e.g. 300 for "under ₹300". null removes it, only if the user says so.'),
  replace_cart: z
    .boolean()
    .default(false)
    .describe("Empties the cart to switch restaurants. Ask the user first."),
});

export const placeOrderInput = z.object({
  confirmation_id: confirmationId.describe("From preview_order, after the user agreed to that preview."),
});

export const trackOrderInput = z.object({
  order_id: z.string().max(100).optional().describe("Leave out for the latest order."),
});

export const cancelOrderInput = z.object({ order_id: z.string().max(100) });

export const noInput = z.object({});

// ---------- Outputs ----------

const dish = z.object({
  id: z.string(),
  name: z.string(),
  price: z.number(),
  veg_type: z.enum(VEG_TYPES),
  jain_friendly: z.boolean(),
  spice_level: z.number(),
  allergens: z.array(z.enum(ALLERGENS)),
  rating: z.number(),
  eta_minutes: z.number().nullable(),
});

const restaurant = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  city: z.string(),
  cuisine: z.string(),
  rating: z.number(),
  is_open: z.boolean(),
  open_hours: z.string(),
  distance_km: z.number(),
});

const searchHit = restaurant.extend({
  eta_minutes: z.number(),
  match_count: z.number(),
  dishes: z.array(dish),
});

export const searchOutput = z.object({
  restaurants: z.array(searchHit),
  no_match: z
    .object({
      reason: z.string(),
      alternatives_note: z.string(),
      alternatives: z.array(searchHit),
    })
    .optional(),
});

export const menuOutput = z.object({
  restaurant: restaurant.extend({ delivers_to_you: z.boolean() }),
  dishes: z.array(dish.extend({ suitable: z.boolean(), problems: z.array(z.string()) })),
});

const namedRestaurant = z.object({ id: z.string(), name: z.string() });
const lines = z.array(
  z.object({
    dish_id: z.string(),
    name: z.string(),
    quantity: z.number(),
    unit_price: z.number(),
    line_total: z.number(),
  }),
);

export const cartOutput = z.object({
  restaurant: namedRestaurant.nullable(),
  items: lines,
  total: z.number(),
  eta_minutes: z.number().nullable(),
  avoid_allergens: z.array(z.enum(ALLERGENS)),
  max_total: z.number().nullable(),
  problems: z.array(z.object({ code: z.string(), message: z.string() })),
  warnings: z.array(z.string()),
  needs_second_confirmation: z.boolean(),
});

const summary = z.object({
  restaurant: namedRestaurant,
  items: lines,
  total: z.number(),
  eta_minutes: z.number(),
  address: z.string(),
});

export const previewOutput = summary.extend({
  confirmation_id: confirmationId,
  expires_at: z.string(),
  warnings: z.array(z.string()),
  needs_second_confirmation: z.boolean(),
});

const status = z.enum(orderStatusEnum.enumValues);

export const orderOutput = summary.extend({
  order_id: z.string(),
  status,
  can_cancel: z.boolean(),
  placed_at: z.string(),
  history: z.array(z.object({ status, at: z.string() })),
});
