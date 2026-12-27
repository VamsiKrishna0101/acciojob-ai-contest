import { AppError } from "../middleware/errors.js";
import { checkDish, isDietAllowed } from "../policy/policy.service.js";
import { getProfile } from "../profile/profile.service.js";
import type { Profile } from "../profile/profile.types.js";
import * as catalogRepository from "./catalog.repository.js";
import type {
  Dish,
  DishView,
  Menu,
  Restaurant,
  RestaurantView,
  SearchFilters,
  SearchHit,
  SearchResult,
} from "./catalog.types.js";
import { distanceKm, etaMinutes, type Location } from "./eta.js";
import { matchesAll, searchWords } from "./text-match.js";

const DEFAULT_LIMIT = 10;
const ALTERNATIVES_LIMIT = 3;
const DISHES_PER_RESTAURANT = 5;

interface Candidate {
  restaurant: Restaurant;
  dish: Dish;
  eta: number;
}

interface Step {
  kind: "text" | "safety" | "preference";
  /** Shown when this step removes the last candidate. */
  reason: string;
  keep: (candidate: Candidate) => boolean;
}

/**
 * Finds dishes the user can actually eat and receive. Their city, diet and
 * allergens always apply, whatever the caller asks for.
 */
export async function search(userId: string, filters: SearchFilters): Promise<SearchResult> {
  const profile = await getProfile(userId);
  const rows = await catalogRepository.findCityCatalog(profile.city);
  const all = rows.map((row) => ({
    ...row,
    eta: etaMinutes([row.dish.prepMinutes], row.restaurant, profile),
  }));

  const steps = buildSteps(all, filters, profile);
  const { left, emptiedBy } = applySteps(all, steps);
  if (!emptiedBy) {
    return { restaurants: toHits(left, filters, profile, filters.limit ?? DEFAULT_LIMIT) };
  }

  const alternatives = findAlternatives(all, steps, emptiedBy, filters);
  return {
    restaurants: [],
    noMatch: {
      reason: emptiedBy.reason,
      alternativesNote: alternatives.note,
      alternatives: toHits(
        alternatives.found,
        // With a price limit, the cheapest dishes come closest.
        filters.maxPrice != null ? { ...filters, sortBy: "price" } : filters,
        profile,
        ALTERNATIVES_LIMIT,
      ),
    },
  };
}

/** The cuisines with at least one open kitchen and one dish that suits the user. */
export async function getCuisines(userId: string): Promise<string[]> {
  const { restaurants } = await search(userId, { limit: Infinity });
  return [...new Set(restaurants.map(({ cuisine }) => cuisine))].sort();
}

export const getDishNames = catalogRepository.findDishNames;

export async function getMenu(userId: string, restaurantId: string): Promise<Menu> {
  const [profile, restaurant, dishes] = await Promise.all([
    getProfile(userId),
    catalogRepository.findRestaurant(restaurantId),
    catalogRepository.findDishesByRestaurant(restaurantId),
  ]);
  if (!restaurant) {
    throw new AppError(404, "RESTAURANT_NOT_FOUND", `There is no restaurant ${restaurantId}.`);
  }

  const deliversToYou = restaurant.city === profile.city;
  return {
    restaurant: { ...toRestaurantView(restaurant, profile), deliversToYou },
    dishes: dishes.map((dish) => {
      const problems = checkDish(profile, dish).map((violation) => violation.message);
      const eta = deliversToYou ? etaMinutes([dish.prepMinutes], restaurant, profile) : null;
      return { ...toDishView(dish, eta), suitable: problems.length === 0, problems };
    }),
  };
}

/** Built from trusted fields. The dataset's own description is never shown. */
export function toRestaurantView(restaurant: Restaurant, address: Location): RestaurantView {
  const { lat, lng, ...rest } = restaurant;
  return {
    ...rest,
    description: `${restaurant.cuisine} restaurant in ${restaurant.city}.`,
    distanceKm: Math.round(distanceKm({ lat, lng }, address) * 10) / 10,
  };
}

/** Steps run in order. The one that leaves nothing explains an empty result. */
function buildSteps(all: Candidate[], filters: SearchFilters, profile: Profile): Step[] {
  const steps: Step[] = [];
  const add = (kind: Step["kind"], reason: string, keep: Step["keep"]) =>
    steps.push({ kind, reason, keep });

  if (filters.cuisine) {
    const words = searchWords(filters.cuisine);
    add("text", `There is no ${filters.cuisine} kitchen in ${profile.city}.`, ({ restaurant }) =>
      matchesAll(words, restaurant.cuisine),
    );
  }
  const words = searchWords(filters.query ?? "");
  if (words.length > 0) {
    add("text", `Nothing in ${profile.city} matches "${filters.query}".`, queryMatcher(all, words));
  }

  add("safety", `Every match conflicts with the user's ${profile.diet} diet.`, ({ dish }) =>
    isDietAllowed(profile.diet, dish),
  );
  if (filters.vegOnly) {
    add("safety", "None of the matches are vegetarian.", ({ dish }) => dish.vegType === "veg");
  }
  const avoid = [...new Set([...profile.allergens, ...(filters.excludeAllergens ?? [])])];
  if (avoid.length > 0) {
    add("safety", `Every match contains something to avoid (${avoid.join(", ")}).`, ({ dish }) =>
      !dish.allergens.some((allergen) => avoid.includes(allergen)),
    );
  }
  add("safety", "Every match is from a restaurant that is closed.", ({ restaurant }) => restaurant.isOpen);

  const { maxPrice, minRating, minSpice, maxSpice, maxEtaMinutes } = filters;
  if (maxPrice != null) {
    add("preference", `No match costs ₹${maxPrice} or less.`, ({ dish }) => dish.price <= maxPrice);
  }
  if (minSpice != null) {
    add("preference", `No match is spicy enough (${minSpice} or more out of 5).`, ({ dish }) => dish.spiceLevel >= minSpice);
  }
  if (maxSpice != null) {
    add("preference", `No match is mild enough (${maxSpice} or less out of 5).`, ({ dish }) => dish.spiceLevel <= maxSpice);
  }
  if (minRating != null) {
    add("preference", `No matching restaurant is rated ${minRating} or more.`, ({ restaurant }) => restaurant.rating >= minRating);
  }
  if (maxEtaMinutes != null) {
    add("preference", `No match can arrive within ${maxEtaMinutes} minutes.`, ({ eta }) => eta <= maxEtaMinutes);
  }
  return steps;
}

/**
 * Dish and cuisine names win over restaurant names: "dosa" should find dosas,
 * not the desserts sold at "Dosa Junction 7".
 */
function queryMatcher(all: Candidate[], words: string[]): Step["keep"] {
  const texts: ((candidate: Candidate) => string)[] = [
    ({ dish, restaurant }) => `${dish.name} ${restaurant.cuisine}`,
    ({ restaurant }) => restaurant.name,
    ({ dish, restaurant }) => `${dish.name} ${restaurant.cuisine} ${restaurant.name}`,
  ];
  const text = texts.find((toText) => all.some((c) => matchesAll(words, toText(c))));
  return (candidate) => text !== undefined && matchesAll(words, text(candidate));
}

function applySteps(all: Candidate[], steps: Step[]): { left: Candidate[]; emptiedBy?: Step } {
  let left = all;
  for (const step of steps) {
    left = left.filter(step.keep);
    if (left.length === 0) return { left, emptiedBy: step };
  }
  return { left };
}

/** Drops what the user asked for or one preference, but never a safety step. */
function findAlternatives(all: Candidate[], steps: Step[], emptiedBy: Step, filters: SearchFilters) {
  if (emptiedBy.kind === "preference") {
    const found = applySteps(all, steps.filter((step) => step !== emptiedBy)).left;
    if (found.length > 0) {
      return { found, note: "These match everything except that one limit." };
    }
  }
  const allowed = applySteps(all, steps.filter((step) => step.kind !== "text")).left;
  // Prefer dishes that share a word with the request: "paneer biryani" → Kadai Paneer.
  const words = searchWords(`${filters.query ?? ""} ${filters.cuisine ?? ""}`);
  const similar = allowed.filter(({ dish, restaurant }) =>
    words.some((word) => matchesAll([word], `${dish.name} ${restaurant.cuisine}`)),
  );
  const found = similar.length > 0 ? similar : allowed;
  if (found.length > 0) {
    return { found, note: "These are different dishes that fit the user's diet, allergens and limits. Offer 1 to 3 by name and price." };
  }
  // Nothing safe fits every limit, so offer what comes closest.
  const closest = applySteps(all, steps.filter((step) => step.kind === "safety")).left;
  return closest.length > 0
    ? { found: closest, note: "Nothing fits every limit. These are safe for the user but break a limit. Offer 1 to 3 by name and price, say which limit they break, and ask." }
    : { found: closest, note: "Nothing in this city is safe for the user." };
}

function toHits(candidates: Candidate[], filters: SearchFilters, profile: Profile, limit: number): SearchHit[] {
  const sortBy = filters.sortBy ?? "rating";
  const sorted = candidates.toSorted((a, b) => {
    if (sortBy === "price") return a.dish.price - b.dish.price;
    if (sortBy === "eta") return a.eta - b.eta;
    return b.restaurant.rating - a.restaurant.rating || b.dish.rating - a.dish.rating;
  });

  // A Map keeps insertion order, so restaurants follow their best dish.
  const groups = Map.groupBy(sorted, ({ restaurant }) => restaurant.id);
  return [...groups.values()].slice(0, limit).map((group) => ({
    ...toRestaurantView(group[0]!.restaurant, profile),
    etaMinutes: Math.min(...group.map(({ eta }) => eta)),
    matchCount: group.length,
    dishes: group.slice(0, DISHES_PER_RESTAURANT).map(({ dish, eta }) => toDishView(dish, eta)),
  }));
}

function toDishView({ restaurantId: _restaurantId, ...dish }: Dish, etaMinutes: number | null): DishView {
  return { ...dish, etaMinutes };
}
