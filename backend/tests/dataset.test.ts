import { expect, it } from "vitest";
import { etaMinutes, CITY_CENTRES } from "../src/catalog/eta.js";
import { loadDataset } from "../src/db/dataset.js";
import { checkDish } from "../src/policy/policy.service.js";

const { restaurants, dishes } = await loadDataset();

it("loads every row, each dish belonging to a real restaurant", () => {
  expect(restaurants).toHaveLength(120);
  expect(dishes).toHaveLength(3000);
  const ids = new Set(restaurants.map((r) => r.id));
  expect(dishes.every((d) => ids.has(d.restaurantId))).toBe(true);
});

it("tags fish dishes, which the dataset leaves untagged", () => {
  const fish = dishes.filter((d) => d.name.startsWith("Fish Fry"));
  expect(fish.length).toBeGreaterThan(0);
  expect(fish.every((d) => d.allergens.includes("fish"))).toBe(true);
});

it("leaves safe, spicy options for sample intent 1", () => {
  const nearby = new Map(
    restaurants.filter((r) => r.city === "Bengaluru" && r.isOpen).map((r) => [r.id, r]),
  );
  const matches = dishes.filter((d) => {
    const restaurant = nearby.get(d.restaurantId);
    return (
      restaurant &&
      d.spiceLevel >= 4 &&
      d.price <= 300 &&
      checkDish({ diet: "veg", allergens: ["peanut"] }, d).length === 0 &&
      etaMinutes([d.prepMinutes], restaurant, CITY_CENTRES.Bengaluru) <= 30
    );
  });
  expect(matches.length).toBeGreaterThan(0);
});
