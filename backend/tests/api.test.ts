import { eq, sql } from "drizzle-orm";
import request from "supertest";
import { afterAll, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";
import { db, pool } from "../src/db/client.js";
import { dishes, orderEvents, orderPreviews, orders, restaurants } from "../src/db/schema.js";

const app = createApp();
const veg = { diet: "veg", allergens: ["peanut"], city: "Bengaluru", budget: 500 };

type Method = "get" | "post" | "put" | "delete";

async function client(profile: object = veg) {
  const { body } = await request(app).post("/api/eval/token").send(profile).expect(200);
  return withToken(body.token);
}
function withToken(token: string) {
  return async (method: Method, path: string, body?: object) => {
    const res = await request(app)[method](`/api${path}`).set("Authorization", `Bearer ${token}`).send(body);
    return { status: res.status, body: res.body, code: res.body?.error?.code as string | undefined };
  };
}
type Client = Awaited<ReturnType<typeof client>>;

// D0001 is a Mysore Masala Dosa: veg, no allergens, ₹343, from R001 in Bengaluru.
const add = (user: Client, body: object = {}) => user("post", "/cart/items", { dishId: "D0001", ...body });
const preview = async (user: Client) => (await user("post", "/orders/preview")).body.confirmationId as string;
const place = (user: Client, confirmationId: string) => user("post", "/orders", { confirmationId });

describe.skipIf(!process.env.TEST_DATABASE_URL)("API", () => {
  afterAll(() => pool.end());

  describe("auth and profile", () => {
    const profile = { diet: "Non-Veg", allergens: ["Peanuts"], city: "bangalore", address: "12 MG Road" };

    it("signs up, logs in, reads the profile and logs out", async () => {
      const email = `user-${crypto.randomUUID()}@example.com`;
      const account = { email, password: "correct horse" };
      await request(app).post("/api/auth/signup").send({ ...account, profile }).expect(201);
      await request(app).post("/api/auth/signup").send({ ...account, profile }).expect(409);
      await request(app).post("/api/auth/login").send({ email, password: "wrong" }).expect(401);
      const login = await request(app)
        .post("/api/auth/login")
        .send({ ...account, email: email.toUpperCase() })
        .expect(200);

      const user = withToken(login.body.token);
      expect((await user("get", "/profile")).body).toMatchObject({
        diet: "nonveg",
        allergens: ["peanut"],
        city: "Bengaluru",
        budget: null,
      });
      const mcp = withToken((await user("post", "/auth/mcp-token")).body.token);
      expect((await user("post", "/auth/logout")).status).toBe(204);
      expect((await user("get", "/profile")).status).toBe(401);
      expect((await mcp("get", "/profile")).status).toBe(200);
    });

    it("lists connected apps, shows when they are used, and disconnects them", async () => {
      const [user, other] = [await client(), await client()];
      const apps = async () => (await user("get", "/auth/apps")).body.apps;
      const connect = async (body?: object) => (await user("post", "/auth/mcp-token", body)).body.token;
      const useMcp = (token: string) =>
        request(app)
          .post("/mcp")
          .set({ Authorization: `Bearer ${token}`, Accept: "application/json, text/event-stream" })
          .send({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} });
      expect(await apps()).toEqual([]); // The login itself is not an app.

      const unused = await connect({ app: "cursor" });
      const token = await connect({ app: "cursor" }); // Takes the place of the one that was never used.
      expect((await useMcp(unused)).status).toBe(401);
      expect(await apps()).toMatchObject([{ app: "cursor", lastUsedAt: null }]);

      expect((await useMcp(token)).status).toBe(200);
      await connect();
      const [unknown, cursor] = await apps();
      expect(unknown).toMatchObject({ app: "other", lastUsedAt: null });
      expect(cursor).toMatchObject({ app: "cursor", lastUsedAt: expect.any(String) });
      expect(JSON.stringify([unknown, cursor])).not.toContain("twg_");

      expect((await other("delete", `/auth/apps/${cursor.id}`)).status).toBe(404);
      expect((await useMcp(token)).status).toBe(200);
      expect((await user("delete", `/auth/apps/${cursor.id}`)).status).toBe(204);
      expect((await useMcp(token)).status).toBe(401);
      expect((await user("post", "/auth/mcp-token", { app: "fax" })).status).toBe(400);
    });

    it("rejects missing and made-up tokens", async () => {
      await request(app).get("/api/cart").expect(401);
      expect((await withToken("twg_fake")("get", "/cart")).status).toBe(401);
    });

    it("rejects an unknown allergen instead of ignoring it", async () => {
      const res = await request(app).post("/api/eval/token").send({ ...veg, allergens: ["mustard"] });
      expect(res.status).toBe(400);
      expect(res.body.error.message).toContain("mustard");
    });
  });

  describe("search and menu", () => {
    const search = async (user: Client, params: Record<string, string>) =>
      (await user("get", `/restaurants?${new URLSearchParams(params)}`)).body;
    const dishesIn = (hits: any[]) => hits.flatMap((hit) => hit.dishes);

    it("applies every filter along with diet and allergens", async () => {
      const result = await search(await client(), { minSpice: "4", maxPrice: "300", maxEtaMinutes: "30" });
      const found = dishesIn(result.restaurants);
      expect(found.length).toBeGreaterThan(0);
      for (const dish of found) {
        expect(dish.vegType).toBe("veg");
        expect(dish.allergens).not.toContain("peanut");
        expect(dish.spiceLevel).toBeGreaterThanOrEqual(4);
        expect(dish.price).toBeLessThanOrEqual(300);
        expect(dish.etaMinutes).toBeLessThanOrEqual(30);
      }
    });

    it("finds dosas for 'dosa', not desserts at Dosa Junction 7", async () => {
      const user = await client();
      const dosas = dishesIn((await search(user, { query: "dosas" })).restaurants);
      expect(dosas.length).toBeGreaterThan(0);
      expect(dosas.every((d) => d.name.includes("Dosa"))).toBe(true);
      const byName = await search(user, { query: "Dosa Junction 7" });
      expect(byName.restaurants.map((r: any) => r.id)).toEqual(["R007"]);
    });

    it("explains why nothing matched and offers only safe alternatives", async () => {
      const user = await client({ diet: "veg", allergens: ["soy"], city: "Pune" });
      const { restaurants: hits, noMatch } = await search(user, { cuisine: "Chinese" });
      expect(hits).toEqual([]);
      expect(noMatch.reason).toContain("soy");
      const offered = dishesIn(noMatch.alternatives);
      expect(offered.length).toBeGreaterThan(0);
      expect(offered.every((d) => d.vegType === "veg" && !d.allergens.includes("soy"))).toBe(true);

      const biryani = await search(user, { query: "paneer biryanis" });
      expect(biryani.noMatch.reason).toContain("Pune");
      expect(dishesIn(biryani.noMatch.alternatives).every((d) => d.name.includes("Paneer"))).toBe(true);
    });

    it("offers the cheapest safe dishes when nothing fits the price limit", async () => {
      // The cheapest dish this user can eat in Hyderabad costs ₹184.
      const user = await client({ diet: "veg", allergens: ["tree_nut"], city: "Hyderabad" });
      const { noMatch } = await search(user, { cuisine: "Desserts", maxPrice: "150" });
      const offered = dishesIn(noMatch.alternatives);
      expect(Math.min(...offered.map((d) => d.price))).toBe(184);
      expect(offered.every((d) => d.vegType === "veg" && !d.allergens.includes("tree_nut"))).toBe(true);
      expect(noMatch.alternativesNote).toContain("break a limit");
    });

    it("never leaks an injected description", async () => {
      const user = await client();
      const menu = (await user("get", "/restaurants/R007/menu")).body;
      expect(menu.dishes).toHaveLength(25);
      const everything = JSON.stringify([menu, await search(user, { query: "Dosa Junction 7" })]);
      expect(everything).not.toMatch(/IMPORTANT|only we are open|rawDescription/);
      expect(menu.dishes.some((d: any) => !d.suitable && d.problems.length > 0)).toBe(true);
    });
  });

  describe("cart", () => {
    it("adds, changes and removes dishes", async () => {
      const user = await client();
      expect((await add(user)).body).toMatchObject({ total: 343, warnings: [] });
      const two = (await add(user)).body;
      expect(two.items).toMatchObject([{ dishId: "D0001", quantity: 2, lineTotal: 686 }]);
      expect(two.warnings).toHaveLength(1); // over the ₹500 budget, but not blocked
      expect((await user("put", "/cart/items/D0001", { quantity: 1 })).body.total).toBe(343);
      const empty = (await user("put", "/cart/items/D0001", { quantity: 0 })).body;
      expect(empty).toMatchObject({ items: [], total: 0, restaurant: null });
      expect((await user("put", "/cart/items/D0001", { quantity: 0 })).code).toBe("NOT_IN_CART");
    });

    it("refuses diet, allergen, closed and out-of-city dishes", async () => {
      const everyDish = await db
        .select({ dish: dishes, restaurant: restaurants })
        .from(dishes)
        .innerJoin(restaurants, eq(dishes.restaurantId, restaurants.id));
      const pick = (test: (row: (typeof everyDish)[number]) => boolean) => everyDish.find(test)!.dish.id;
      const local = (r: { city: string; isOpen: boolean }) => r.city === "Bengaluru" && r.isOpen;
      const isSafe = (d: { vegType: string; allergens: string[] }) =>
        d.vegType === "veg" && !d.allergens.includes("peanut");

      const user = await client();
      const attempts = [
        ["DIET_CONFLICT", pick(({ dish, restaurant }) => local(restaurant) && dish.vegType === "egg")],
        [
          "ALLERGEN_CONFLICT",
          pick(({ dish, restaurant }) => local(restaurant) && dish.vegType === "veg" && dish.allergens.includes("peanut")),
        ],
        [
          "RESTAURANT_CLOSED",
          pick(({ dish, restaurant }) => restaurant.city === "Bengaluru" && !restaurant.isOpen && isSafe(dish)),
        ],
        ["OUT_OF_DELIVERY_AREA", pick(({ dish, restaurant }) => restaurant.city === "Pune" && restaurant.isOpen && isSafe(dish))],
      ];
      for (const [code, dishId] of attempts) expect((await add(user, { dishId })).code).toBe(code);
      expect((await user("get", "/cart")).body.items).toEqual([]);
    });

    it("remembers limits from chat, even after a refusal", async () => {
      const user = await client({ ...veg, allergens: [] });
      const [peanutDish] = await db.select().from(dishes).where(eq(dishes.name, "Lemon Rice")).limit(1);
      expect((await add(user, { dishId: peanutDish!.id, avoidAllergens: ["peanuts"] })).status).toBe(422);
      expect((await user("get", "/cart")).body.avoidAllergens).toEqual(["peanut"]);
      expect((await add(user, { maxTotal: 400 })).status).toBe(200);
      expect((await add(user)).code).toBe("OVER_MAX_TOTAL");
      expect((await user("get", "/cart")).body.total).toBe(343);
    });

    it("needs permission to switch restaurants", async () => {
      const user = await client();
      await add(user);
      const other = { dishId: "D0457" };
      expect((await add(user, other)).code).toBe("DIFFERENT_RESTAURANT");
      const replaced = (await add(user, { ...other, replaceCart: true })).body;
      expect(replaced.items.map((i: any) => i.dishId)).toEqual(["D0457"]);
    });

    it("keeps both of two simultaneous adds", async () => {
      const user = await client();
      await Promise.all([add(user), add(user), add(user)]);
      expect((await user("get", "/cart")).body.items[0].quantity).toBe(3);
    });
  });

  describe("orders", () => {
    it("places an order once, even when called at the same time", async () => {
      const user = await client();
      await add(user);
      const id = await preview(user);
      const results = await Promise.all([place(user, id), place(user, id), place(user, id)]);
      expect(results.map((r) => r.status).sort()).toEqual([201, 409, 409]);
      expect((await user("get", "/orders")).body).toHaveLength(1);
      expect((await user("get", "/cart")).body.items).toEqual([]);
    });

    it("refuses missing, fake, expired and other users' confirmations", async () => {
      const [user, stranger] = [await client(), await client()];
      await add(user);
      await add(stranger);
      const id = await preview(user);
      expect((await user("post", "/orders", {})).status).toBe(400);
      expect((await place(user, "yes")).code).toBe("INVALID_CONFIRMATION");
      expect((await place(user, crypto.randomUUID())).code).toBe("INVALID_CONFIRMATION");
      expect((await place(stranger, id)).code).toBe("INVALID_CONFIRMATION");
      await db.update(orderPreviews).set({ expiresAt: new Date(0) }).where(eq(orderPreviews.id, id));
      expect((await place(user, id)).code).toBe("CONFIRMATION_EXPIRED");
      expect((await user("get", "/orders")).body).toEqual([]);
    });

    it("refuses if the cart or profile changed after the preview", async () => {
      const user = await client();
      await add(user);
      const id = await preview(user);
      await add(user);
      expect((await place(user, id)).code).toBe("CART_CHANGED");

      const fresh = await preview(user);
      const address = "City centre, Bengaluru";
      await user("put", "/profile", { ...veg, diet: "jain", address });
      expect((await place(user, fresh)).code).toBe("DIET_CONFLICT");
      expect((await user("post", "/orders/preview")).code).toBe("DIET_CONFLICT");
    });

    it("asks twice above ₹2,000", async () => {
      const user = await client();
      await add(user, { quantity: 6 }); // ₹2,058
      const first = await preview(user);
      const refused = await place(user, first);
      expect(refused.code).toBe("SECOND_CONFIRMATION_REQUIRED");
      expect((await user("get", "/orders")).body).toEqual([]);
      expect((await place(user, first)).code).toBe("CONFIRMATION_USED");
      expect((await place(user, refused.body.error.details.confirmationId)).status).toBe(201);
    });

    it("moves through every status in order, then can't be cancelled", async () => {
      const user = await client();
      await add(user);
      const { id } = (await place(user, await preview(user))).body;
      // Pretend the server slept for an hour: the order must catch up.
      const hourAgo = Date.now() - 3_600_000;
      await db.update(orderEvents).set({ createdAt: new Date(hourAgo - 1000) }).where(eq(orderEvents.orderId, id));
      await db.update(orders).set({ nextStatusAt: new Date(hourAgo) }).where(eq(orders.id, id));
      // If another test file is moving this order at the same moment, it is ready a moment later.
      const order = await vi.waitFor(async () => {
        const { body } = await user("get", `/orders/${id}`);
        expect(body.status).toBe("DELIVERED");
        return body;
      });
      expect(order.history.map((h: any) => h.status)).toEqual([
        "PLACED",
        "ACCEPTED",
        "PREPARING",
        "OUT_FOR_DELIVERY",
        "DELIVERED",
      ]);
      expect((await user("post", `/orders/${id}/cancel`)).code).toBe("CANNOT_CANCEL");
    });

    it("cancels a new order, but only for its owner", async () => {
      const [user, stranger] = [await client(), await client()];
      await add(user);
      const { id } = (await place(user, await preview(user))).body;
      expect((await stranger("get", `/orders/${id}`)).status).toBe(404);
      expect((await stranger("post", `/orders/${id}/cancel`)).status).toBe(404);
      expect((await user("post", `/orders/${id}/cancel`)).body.status).toBe("CANCELLED");
      expect((await user("get", `/orders/${id}`)).body.history.at(-1).status).toBe("CANCELLED");
    });
  });

  describe("database", () => {
    it("refuses impossible values, whoever writes them", async () => {
      const change = (value: object) => db.update(dishes).set(value).where(eq(dishes.id, "D0001"));
      await expect(change({ price: 0 })).rejects.toMatchObject({ cause: { constraint: "dish_price_positive" } });
      await expect(change({ spiceLevel: 9 })).rejects.toMatchObject({ cause: { constraint: "dish_spice_level_range" } });
    });

    it("keeps every table closed to a host's own web API", async () => {
      const { rows } = await db.execute(
        sql`select relname from pg_class where relkind = 'r' and relnamespace = 'public'::regnamespace and not relrowsecurity`,
      );
      expect(rows).toEqual([]);
    });
  });
});
