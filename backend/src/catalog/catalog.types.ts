import { z } from "zod";
import type { Allergen, PolicyDish } from "../policy/policy.types.js";
import { allergensSchema } from "../profile/profile.types.js";

export const SORT_OPTIONS = ["rating", "price", "eta"] as const;

export interface SearchFilters {
  /** Words from a dish, cuisine or restaurant name. */
  query?: string;
  cuisine?: string;
  vegOnly?: boolean;
  maxPrice?: number;
  minRating?: number;
  maxEtaMinutes?: number;
  minSpice?: number;
  maxSpice?: number;
  /** Added to the allergens in the user's profile. */
  excludeAllergens?: Allergen[];
  sortBy?: (typeof SORT_OPTIONS)[number];
  limit?: number;
}

/** URL query strings are all text, so numbers and booleans are converted here. */
export const searchQuerySchema: z.ZodType<SearchFilters> = z.object({
  query: z.string().trim().max(200).optional(),
  cuisine: z.string().trim().max(50).optional(),
  vegOnly: z.stringbool().optional(),
  maxPrice: z.coerce.number().positive().optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  maxEtaMinutes: z.coerce.number().positive().optional(),
  minSpice: z.coerce.number().int().min(0).max(5).optional(),
  maxSpice: z.coerce.number().int().min(0).max(5).optional(),
  excludeAllergens: z
    .string()
    .transform((text) => text.split(",").filter((word) => word.trim()))
    .pipe(allergensSchema)
    .optional(),
  sortBy: z.enum(SORT_OPTIONS).optional(),
  limit: z.coerce.number().int().min(1).max(20).optional(),
});

/** A restaurant as the rest of the app sees it: without the untrusted description. */
export interface Restaurant {
  id: string;
  name: string;
  city: string;
  cuisine: string;
  lat: number;
  lng: number;
  rating: number;
  openHours: string;
  isOpen: boolean;
  priceBand: number;
}

export interface Dish extends PolicyDish {
  restaurantId: string;
  spiceLevel: number;
  prepMinutes: number;
  rating: number;
}

export interface DishView extends Omit<Dish, "restaurantId"> {
  etaMinutes: number | null;
}

export interface RestaurantView {
  id: string;
  name: string;
  description: string;
  city: string;
  cuisine: string;
  rating: number;
  isOpen: boolean;
  openHours: string;
  priceBand: number;
  distanceKm: number;
}

export interface SearchHit extends RestaurantView {
  /** Fastest ETA among the matching dishes. */
  etaMinutes: number;
  matchCount: number;
  /** The best few matches. get_menu returns the rest. */
  dishes: DishView[];
}

export interface SearchResult {
  restaurants: SearchHit[];
  /** Set only when nothing matched, so the agent can explain why and offer something else. */
  noMatch?: { reason: string; alternativesNote: string; alternatives: SearchHit[] };
}

export interface Menu {
  restaurant: RestaurantView & { deliversToYou: boolean };
  dishes: (DishView & { suitable: boolean; problems: string[] })[];
}
