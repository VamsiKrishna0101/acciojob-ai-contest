import { CITY_CENTRES, type City } from "../catalog/eta.js";

export type Weather = "rain" | "hot" | "cold";

const CACHE_MS = 30 * 60_000;
const TIMEOUT_MS = 1_500;
const cache = new Map<string, { weather: Weather | null; expiresAt: number }>();

/**
 * Current weather in the user's city, from Open-Meteo (free, no key). Only the city
 * centre is sent, never the address. It is a nice extra, so any failure means null.
 */
export async function getWeather(city: string): Promise<Weather | null> {
  const cached = cache.get(city);
  if (cached && cached.expiresAt > Date.now()) return cached.weather;
  const weather = await fetchWeather(CITY_CENTRES[city as City]).catch(() => null);
  cache.set(city, { weather, expiresAt: Date.now() + CACHE_MS });
  return weather;
}

async function fetchWeather({ lat, lng }: { lat: number; lng: number }): Promise<Weather | null> {
  const response = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,precipitation`,
    { signal: AbortSignal.timeout(TIMEOUT_MS) },
  );
  const { current } = (await response.json()) as { current: { temperature_2m: number; precipitation: number } };
  if (current.precipitation > 0) return "rain";
  if (current.temperature_2m >= 32) return "hot";
  if (current.temperature_2m <= 18) return "cold";
  return null;
}
