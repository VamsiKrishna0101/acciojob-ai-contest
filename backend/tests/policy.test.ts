import { describe, expect, it } from "vitest";
import { checkCart, checkDish, isDietAllowed, normalizeAllergens } from "../src/policy/policy.service.js";
import type { PolicyContext, PolicyDish } from "../src/policy/policy.types.js";

const context: PolicyContext = { diet: "veg", allergens: ["peanut"], city: "Pune" };
const restaurant = { id: "R1", name: "Test Kitchen", city: "Pune", isOpen: true };
const dish: PolicyDish = {
  id: "D1",
  name: "Kadai Paneer",
  vegType: "veg",
  jainFriendly: false,
  allergens: ["dairy"],
  price: 200,
};
const codes = (violations: { code: string }[]) => violations.map((v) => v.code);

describe("diet", () => {
  const plainVeg = { vegType: "veg", jainFriendly: false } as const;
  const jainVeg = { vegType: "veg", jainFriendly: true } as const;
  const egg = { vegType: "egg", jainFriendly: false } as const;
  const meat = { vegType: "nonveg", jainFriendly: false } as const;

  it.each([
    ["veg", [true, true, false, false]],
    ["jain", [false, true, false, false]],
    ["eggetarian", [true, true, true, false]],
    ["nonveg", [true, true, true, true]],
  ] as const)("%s allows only the right dishes", (diet, expected) => {
    expect([plainVeg, jainVeg, egg, meat].map((d) => isDietAllowed(diet, d))).toEqual(expected);
  });

  it("does not trust a Jain label on a dish that is not veg", () => {
    expect(isDietAllowed("jain", { vegType: "egg", jainFriendly: true })).toBe(false);
  });
});

describe("allergens", () => {
  it("blocks a dish containing the user's allergen", () => {
    expect(codes(checkDish(context, { ...dish, allergens: ["gluten", "peanut"] }))).toEqual([
      "ALLERGEN_CONFLICT",
    ]);
    expect(checkDish(context, dish)).toEqual([]);
  });

  it("understands plurals, casing and common words", () => {
    expect(normalizeAllergens(["Peanuts", " tree nuts ", "Milk", "eggs"])).toEqual({
      allergens: ["dairy", "peanut", "tree_nut", "egg"],
      unknown: [],
    });
    expect(normalizeAllergens(["nuts"]).allergens).toEqual(["peanut", "tree_nut"]);
  });

  it("reports unknown allergens instead of ignoring them", () => {
    expect(normalizeAllergens(["mustard", "constructor"])).toEqual({
      allergens: [],
      unknown: ["mustard", "constructor"],
    });
  });
});

describe("cart", () => {
  it("allows a valid cart and adds up the total", () => {
    expect(checkCart(context, restaurant, [{ dish, quantity: 2 }])).toEqual({
      allowed: true,
      total: 400,
      violations: [],
      overBudget: false,
      needsSecondConfirmation: false,
    });
  });

  it("asks again only above ₹2,000", () => {
    const at = (price: number) =>
      checkCart(context, restaurant, [{ dish: { ...dish, price }, quantity: 1 }]);
    expect(at(2000).needsSecondConfirmation).toBe(false);
    expect(at(2001).needsSecondConfirmation).toBe(true);
  });

  it("warns over the profile budget but blocks over a stated limit", () => {
    const items = [{ dish, quantity: 2 }];
    const overBudget = checkCart({ ...context, budget: 300 }, restaurant, items);
    expect(overBudget).toMatchObject({ allowed: true, overBudget: true });
    const overLimit = checkCart({ ...context, maxTotal: 300 }, restaurant, items);
    expect(codes(overLimit.violations)).toEqual(["OVER_MAX_TOTAL"]);
    expect(checkCart({ ...context, maxTotal: 400 }, restaurant, items).allowed).toBe(true);
  });

  it("blocks closed restaurants, other cities and empty carts", () => {
    const closedElsewhere = { ...restaurant, isOpen: false, city: "Delhi" };
    const decision = checkCart(context, closedElsewhere, []);
    expect(decision.allowed).toBe(false);
    expect(codes(decision.violations)).toEqual([
      "RESTAURANT_CLOSED",
      "OUT_OF_DELIVERY_AREA",
      "EMPTY_CART",
    ]);
  });
});
