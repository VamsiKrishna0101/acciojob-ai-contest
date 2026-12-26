import type { Diet } from "../policy/policy.types.js";
import type { Suggestions } from "./agent.types.js";
import type { Weather } from "./agent.weather.js";

type Meal = "breakfast" | "lunch" | "snack" | "dinner" | "late night";

const IDEAS: Record<Meal, { label: string; prompt: string }[]> = {
  breakfast: [
    { label: "Light breakfast", prompt: "A light South Indian breakfast under ₹250" },
    { label: "Something quick", prompt: "The fastest breakfast you can get me" },
  ],
  lunch: [
    { label: "Healthy lunch", prompt: "A healthy lunch under ₹350" },
    { label: "Biryani time", prompt: "A good biryani for lunch" },
  ],
  snack: [
    { label: "Evening chaat", prompt: "Street food for an evening snack under ₹200" },
    { label: "Something sweet", prompt: "A dessert under ₹200" },
  ],
  dinner: [
    { label: "Spicy dinner", prompt: "Something spicy for dinner under ₹400" },
    { label: "Comfort food", prompt: "North Indian comfort food for dinner" },
  ],
  "late night": [
    { label: "Midnight sweet", prompt: "A dessert that arrives fast" },
    { label: "Late-night bite", prompt: "The fastest thing you can get me right now" },
  ],
};

const DIET_IDEAS: Record<Diet, { label: string; prompt: string }> = {
  veg: { label: "Paneer please", prompt: "The best paneer dish under ₹400" },
  jain: { label: "Jain special", prompt: "Something nice and Jain-friendly under ₹350" },
  eggetarian: { label: "Egg fix", prompt: "An egg dish under ₹300" },
  nonveg: { label: "Chicken biryani", prompt: "Chicken biryani for two" },
};

const WEATHER_IDEAS: Record<Weather, { label: string; prompt: string }> = {
  rain: { label: "Rainy day chaat", prompt: "Street food for a rainy day under ₹250" },
  hot: { label: "Beat the heat", prompt: "A dessert for a hot day under ₹200" },
  cold: { label: "Warm me up", prompt: "Something spicy for a cold day under ₹400" },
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

export function buildSuggestions(
  profile: { name: string | null; diet: Diet },
  favourite: { dishName: string; restaurantName: string } | undefined,
  weather: Weather | null,
  now = new Date(),
): Suggestions {
  const meal = currentMeal(now);
  const usual = favourite && {
    label: `Your usual from ${favourite.restaurantName}?`,
    prompt: `Order my usual ${favourite.dishName} from ${favourite.restaurantName}`,
  };
  const question = meal === "late night" ? "Up late and hungry?" : `What’s for ${meal === "snack" ? "a snack" : meal}?`;
  return {
    greeting: profile.name ? `Hi ${profile.name}! ${question}` : question,
    chips: [...(usual ? [usual] : []), ...(weather ? [WEATHER_IDEAS[weather]] : []), ...IDEAS[meal], DIET_IDEAS[profile.diet]],
  };
}
