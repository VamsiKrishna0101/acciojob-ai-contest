import type { SearchFilters } from "../catalog/catalog.types.js";
import type { Diet } from "../policy/policy.types.js";
import type { Suggestions } from "./agent.types.js";
import type { Weather } from "./agent.weather.js";

type Meal = "breakfast" | "lunch" | "snack" | "dinner" | "late night";

interface Idea {
  label: string;
  prompt: string;
  /** The search behind the prompt. An idea is shown only if this finds something. */
  filters: SearchFilters;
}

const MAX_CHIPS = 4;

const IDEAS: Record<Meal, Idea[]> = {
  breakfast: [
    {
      label: "Light breakfast",
      prompt: "A light South Indian breakfast under ₹250",
      filters: { cuisine: "South Indian", maxPrice: 250, maxSpice: 2 },
    },
    { label: "Something quick", prompt: "The fastest breakfast you can get me", filters: { sortBy: "eta" } },
  ],
  lunch: [
    { label: "Healthy lunch", prompt: "A healthy lunch under ₹350", filters: { cuisine: "Healthy", maxPrice: 350 } },
    { label: "Biryani time", prompt: "A good biryani for lunch", filters: { cuisine: "Biryani" } },
    {
      label: "North Indian lunch",
      prompt: "A North Indian lunch under ₹300",
      filters: { cuisine: "North Indian", maxPrice: 300 },
    },
    { label: "Dosa for lunch", prompt: "A good dosa for lunch", filters: { query: "dosa" } },
  ],
  snack: [
    {
      label: "Evening chaat",
      prompt: "Street food for an evening snack under ₹200",
      filters: { cuisine: "Street Food", maxPrice: 200 },
    },
    {
      label: "Something sweet",
      prompt: "A dessert under ₹200",
      filters: { cuisine: "Desserts", maxPrice: 200 },
    },
    { label: "Quick bite", prompt: "The fastest snack under ₹200", filters: { maxPrice: 200, sortBy: "eta" } },
  ],
  dinner: [
    { label: "Spicy dinner", prompt: "Something spicy for dinner under ₹400", filters: { minSpice: 4, maxPrice: 400 } },
    {
      label: "Comfort food",
      prompt: "North Indian comfort food for dinner",
      filters: { cuisine: "North Indian" },
    },
    { label: "Biryani night", prompt: "A good biryani for dinner", filters: { cuisine: "Biryani" } },
  ],
  "late night": [
    { label: "Midnight sweet", prompt: "A dessert that arrives fast", filters: { cuisine: "Desserts", sortBy: "eta" } },
    { label: "Late-night bite", prompt: "The fastest thing you can get me right now", filters: { sortBy: "eta" } },
  ],
};

const DIET_IDEAS: Record<Diet, Idea> = {
  veg: { label: "Paneer please", prompt: "The best paneer dish under ₹400", filters: { query: "paneer", maxPrice: 400 } },
  jain: { label: "Jain special", prompt: "Something nice and Jain-friendly under ₹350", filters: { maxPrice: 350 } },
  eggetarian: { label: "Egg fix", prompt: "An egg dish under ₹300", filters: { query: "egg", maxPrice: 300 } },
  nonveg: { label: "Chicken please", prompt: "The best chicken dish under ₹500", filters: { query: "chicken", maxPrice: 500 } },
};

const WEATHER_IDEAS: Record<Weather, Idea> = {
  rain: {
    label: "Rainy day chaat",
    prompt: "Street food for a rainy day under ₹250",
    filters: { cuisine: "Street Food", maxPrice: 250 },
  },
  hot: {
    label: "Beat the heat",
    prompt: "A dessert for a hot day under ₹200",
    filters: { cuisine: "Desserts", maxPrice: 200 },
  },
  cold: {
    label: "Warm me up",
    prompt: "Something spicy for a cold day under ₹400",
    filters: { minSpice: 4, maxPrice: 400 },
  },
};

/** The dataset is Indian, so the meal always follows Indian time. */
export function currentMeal(now = new Date()): Meal {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Asia/Kolkata" }).format(now),
  );
  if (hour < 5 || hour >= 22) return "late night";
  if (hour < 11) return "breakfast";
  if (hour < 16) return "lunch";
  if (hour < 19) return "snack";
  return "dinner";
}

/** What fits the weather, the time of day and the diet, best first. */
export function listIdeas(diet: Diet, weather: Weather | null, now = new Date()): Idea[] {
  const [first, ...others] = IDEAS[currentMeal(now)];
  return [...(weather ? [WEATHER_IDEAS[weather]] : []), first!, DIET_IDEAS[diet], ...others];
}

export function buildSuggestions(
  name: string | null,
  favourite: { dishName: string; restaurantName: string } | undefined,
  ideas: Idea[],
  now = new Date(),
): Suggestions {
  const meal = currentMeal(now);
  const usual = favourite && {
    label: `Your usual from ${favourite.restaurantName}?`,
    prompt: `Order my usual ${favourite.dishName} from ${favourite.restaurantName}`,
  };
  const question = meal === "late night" ? "Up late and hungry?" : `What’s for ${meal === "snack" ? "a snack" : meal}?`;
  const chips = [...(usual ? [usual] : []), ...ideas].slice(0, MAX_CHIPS);
  return {
    greeting: name ? `Hi ${name}! ${question}` : question,
    chips: chips.map(({ label, prompt }) => ({ label, prompt })),
  };
}
