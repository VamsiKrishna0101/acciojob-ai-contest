export interface Location {
  lat: number;
  lng: number;
}

/** Roads are longer than a straight line. */
const ROAD_FACTOR = 1.3;
const RIDER_SPEED_KMPH = 25;
const EARTH_RADIUS_KM = 6371;

/**
 * Default address when we only know the city (eval users).
 * Each point is the average location of that city's restaurants in the dataset.
 */
export const CITY_CENTRES = {
  Bengaluru: { lat: 12.968, lng: 77.5871 },
  Mumbai: { lat: 19.059, lng: 72.8782 },
  Delhi: { lat: 28.6225, lng: 77.2146 },
  Hyderabad: { lat: 17.3892, lng: 78.4804 },
  Pune: { lat: 18.5116, lng: 73.8745 },
  Chennai: { lat: 13.0689, lng: 80.2747 },
} as const satisfies Record<string, Location>;

export type City = keyof typeof CITY_CENTRES;
export const CITIES = Object.keys(CITY_CENTRES) as City[];

/** Straight-line distance in km (haversine formula). */
export function distanceKm(from: Location, to: Location): number {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const halfLat = radians(to.lat - from.lat) / 2;
  const halfLng = radians(to.lng - from.lng) / 2;
  const a =
    Math.sin(halfLat) ** 2 +
    Math.cos(radians(from.lat)) * Math.cos(radians(to.lat)) * Math.sin(halfLng) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}

export function travelMinutes(from: Location, to: Location): number {
  return ((distanceKm(from, to) * ROAD_FACTOR) / RIDER_SPEED_KMPH) * 60;
}

/**
 * ETA = slowest dish + travel. Dishes cook in parallel, so prep times don't add up.
 * Rounded up, so "within 30 minutes" is never optimistic.
 */
export function etaMinutes(
  prepMinutes: readonly number[],
  restaurant: Location,
  address: Location,
): number {
  return Math.ceil(Math.max(0, ...prepMinutes) + travelMinutes(restaurant, address));
}
