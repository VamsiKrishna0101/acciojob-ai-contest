import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { namedDishes, type BoardDish } from "../src/lib/dishes";
import { readOffers } from "../src/lib/offers";
import { quickAnswers } from "../src/lib/quickAnswers";
import type { ChatMessage } from "../src/lib/types";

// No browser here: these check how the app finds the dishes in what Genie writes.

const read = (file: string) => JSON.parse(readFileSync(`../backend/data/${file}.json`, "utf8"));
const restaurants = new Map<string, any>(read("restaurants").map((restaurant: any) => [restaurant.id, restaurant]));

test("every dish of the dataset is found by its name and price", () => {
  const cities = Map.groupBy(read("dishes"), (dish: any) => restaurants.get(dish.restaurant_id).city);
  for (const inCity of cities.values()) {
    const dishes = inCity.map((dish: any) => ({
      ...dish,
      restaurantName: restaurants.get(dish.restaurant_id).name,
    })) as BoardDish[];
    for (const { name, price, restaurantName } of dishes) {
      for (const text of [
        `- ${name} for ₹${price} from ${restaurantName}, the best rated.`,
        `- ${name} ₹${price} mein, ${restaurantName} se.`,
      ]) {
        expect(namedDishes(text, dishes), text).toMatchObject([{ name, price, restaurantName }]);
      }
    }
  }
});

const found = {
  restaurants: [
    {
      name: "Sweet Corner 85",
      dishes: [
        { id: "D1", name: "Masala Dosa (Large)", price: 272 },
        { id: "D2", name: "Mysore Masala Dosa (Regular)", price: 272 },
      ],
    },
    { name: "Royal Co 19", dishes: [{ id: "D3", name: "Schezwan Fried Rice", price: 286 }] },
  ],
};
const reply = (text: string, isWriting = false) => {
  const search = { type: "dynamic-tool", toolName: "search_restaurants", state: "output-available", output: found };
  const message = { id: "1", role: "assistant", parts: [search, { type: "text", text }] } as unknown as ChatMessage;
  const { before, offers, after } = readOffers([message], 0, isWriting);
  return { before, offers: offers.map(({ dish, why }) => [dish.id, why]), after };
};

test("a list of dishes becomes rows with Genie's reasons", () => {
  const list =
    "Hi Ravi:\n\n- Mysore Masala Dosa (Regular) for ₹272 from Sweet Corner 85, the fastest.\n" +
    "- Schezwan Fried Rice ₹286 mein, Royal Co 19 se, sabse teekha.";
  expect(reply(`${list}\n\nWhich one?`)).toEqual({
    before: "Hi Ravi:",
    offers: [
      ["D2", "The fastest"],
      ["D3", "Sabse teekha"],
    ],
    after: "Which one?",
  });
  const reasonOf = (why: string) => reply(`- Schezwan Fried Rice for ₹286 from Royal Co 19, ${why}.`).offers[0]![1];
  expect(reasonOf("which will be at your door before the others")).toBe("Will be at your door before the others");
  expect(reasonOf("because it's one of the best rated")).toBe("One of the best rated");
  expect(reasonOf("jo sabse jaldi aayega")).toBe("Sabse jaldi aayega");
  expect(reasonOf("Italian herbs, as you like")).toBe("Italian herbs, as you like");
  // Half a line is not shown while Genie is still writing it.
  expect(reply("Hi Ravi:\n\n- Mysore Masala Dosa (Reg", true)).toEqual({ before: "Hi Ravi:", offers: [], after: "" });
  // Spoken answers have no list. The words stay as they are.
  const spoken = "Mysore Masala Dosa hai ₹272 mein, ya Schezwan Fried Rice ₹286 mein. Kaunsa loge?";
  expect(reply(spoken)).toMatchObject({ before: spoken, offers: [["D2"], ["D3"]] });
});

test("a cuisine that the city does not have is not a quick answer", () => {
  const search = {
    type: "dynamic-tool",
    toolName: "search_restaurants",
    state: "output-available",
    input: { cuisine: "Chinese" },
    output: { restaurants: [], no_match: { reason: "There is no Chinese kitchen in Hyderabad.", alternatives: [] } },
  };
  const text = "There is no Chinese kitchen here. Would you like South Indian or Healthy food?";
  const message = { id: "1", role: "assistant", parts: [search, { type: "text", text }] } as unknown as ChatMessage;
  expect(quickAnswers(message)).toEqual(["South Indian", "Healthy"]);
});
