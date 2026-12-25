import { expect, it } from "vitest";
import { CITY_CENTRES, distanceKm, etaMinutes } from "../src/catalog/eta.js";

const home = CITY_CENTRES.Bengaluru;

it("measures distance", () => {
  expect(distanceKm(home, home)).toBe(0);
  // One degree of latitude is about 111 km.
  expect(distanceKm({ lat: 12, lng: 77 }, { lat: 13, lng: 77 })).toBeCloseTo(111.19, 1);
});

it("uses the slowest dish, not the sum", () => {
  expect(etaMinutes([10, 25, 15], home, home)).toBe(25);
});

it("adds travel time and rounds up", () => {
  // 5 km straight = 6.5 km by road = 15.6 minutes at 25 km/h.
  const fiveKmAway = { lat: home.lat + 5 / 111.195, lng: home.lng };
  expect(etaMinutes([10], fiveKmAway, home)).toBe(26);
});
