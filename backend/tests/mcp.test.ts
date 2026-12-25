import type { AddressInfo } from "node:net";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { Client as OldClient } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport as OldTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { afterAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { pool } from "../src/db/client.js";

const server = createApp().listen(0, "127.0.0.1");
await new Promise((resolve) => server.once("listening", resolve));
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
const mcpUrl = new URL(`${base}/mcp`);

const info = { name: "test", version: "1.0.0" };
const headers = (token: string) => ({ requestInit: { headers: { Authorization: `Bearer ${token}` } } });

async function newToken(profile: object = {}): Promise<string> {
  const res = await fetch(`${base}/api/eval/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ diet: "veg", allergens: ["peanut"], city: "Bengaluru", budget: 500, ...profile }),
  });
  return ((await res.json()) as { token: string }).token;
}

async function connect(profile?: object) {
  const client = new Client(info);
  await client.connect(new StreamableHTTPClientTransport(mcpUrl, headers(await newToken(profile))));
  return client;
}

/** Calls a tool and returns its output, or its error. */
async function call(client: Client, name: string, args: Record<string, unknown> = {}) {
  const result: any = await client.callTool({ name, arguments: args });
  const text = JSON.parse(result.content[0].text);
  if (!result.isError) expect(result.structuredContent).toEqual(text);
  return { ok: !result.isError, data: result.isError ? text.error : text };
}

describe.skipIf(!process.env.TEST_DATABASE_URL)("MCP server", () => {
  afterAll(async () => {
    await new Promise((resolve) => server.close(resolve));
    await pool.end();
  });

  it("requires a valid bearer token", async () => {
    for (const Authorization of ["", "Bearer twg_fake"]) {
      const res = await fetch(mcpUrl, { method: "POST", headers: { Authorization }, body: "{}" });
      expect(res.status).toBe(401);
      expect(res.headers.get("www-authenticate")).toContain("Bearer");
    }
  });

  it("offers exactly the 8 tools, each with input and output schemas", async () => {
    const { tools } = await (await connect()).listTools();
    expect(tools.map((t) => t.name)).toEqual([
      "search_restaurants",
      "get_menu",
      "add_to_cart",
      "view_cart",
      "preview_order",
      "place_order",
      "track_order",
      "cancel_order",
    ]);
    for (const tool of tools) {
      expect(tool.inputSchema.type).toBe("object");
      expect(tool.outputSchema).toBeDefined();
    }
    expect(tools.find((t) => t.name === "place_order")!.inputSchema.required).toEqual(["confirmation_id"]);
  });

  it("orders from search to cancel", async () => {
    const client = await connect();
    const found = await call(client, "search_restaurants", { min_spice: 4, max_price: 300, max_eta_minutes: 30 });
    const dish = found.data.restaurants[0].dishes[0];
    const cart = await call(client, "add_to_cart", { dish_id: dish.id, max_total: 300 });
    expect(cart.data).toMatchObject({ total: dish.price, max_total: 300 });
    expect((await call(client, "view_cart")).data).toEqual(cart.data);

    expect((await call(client, "place_order", { confirmation_id: "yes" })).data.code).toBe("INVALID_CONFIRMATION");
    const preview = await call(client, "preview_order");
    const order = await call(client, "place_order", { confirmation_id: preview.data.confirmation_id });
    expect(order.data).toMatchObject({ status: "PLACED", total: dish.price });

    const tracked = await call(client, "track_order");
    expect(tracked.data.order_id).toBe(order.data.order_id);
    const cancelled = await call(client, "cancel_order", { order_id: order.data.order_id });
    expect(cancelled.data.status).toBe("CANCELLED");
  });

  it("edits the cart: make it two, then remove", async () => {
    const client = await connect();
    await call(client, "add_to_cart", { dish_id: "D0001" });
    const two = await call(client, "add_to_cart", { dish_id: "D0001", quantity: 2, mode: "set" });
    expect(two.data.items[0].quantity).toBe(2);
    expect((await call(client, "add_to_cart", { dish_id: "D0001", quantity: 0 })).ok).toBe(false);
    const none = await call(client, "add_to_cart", { dish_id: "D0001", quantity: 0, mode: "set" });
    expect(none.data.items).toEqual([]);
  });

  it("refuses unsafe dishes and unknown allergens", async () => {
    const client = await connect();
    const menu = await call(client, "get_menu", { restaurant_id: "R007" });
    for (const dish of menu.data.dishes.filter((d: any) => !d.suitable)) {
      const refused = await call(client, "add_to_cart", { dish_id: dish.id });
      expect(["DIET_CONFLICT", "ALLERGEN_CONFLICT"]).toContain(refused.data.code);
    }
    const unknown = await call(client, "add_to_cart", { dish_id: "D0001", avoid_allergens: ["mustard"] });
    expect(unknown.data.code).toBe("VALIDATION_ERROR");
    expect((await call(client, "view_cart")).data.items).toEqual([]);
  });

  it("asks twice above ₹2,000 and gives the new confirmation id", async () => {
    const client = await connect();
    await call(client, "add_to_cart", { dish_id: "D0001", quantity: 6 });
    const preview = await call(client, "preview_order");
    expect(preview.data.needs_second_confirmation).toBe(true);
    const first = await call(client, "place_order", { confirmation_id: preview.data.confirmation_id });
    expect(first).toMatchObject({ ok: false, data: { code: "SECOND_CONFIRMATION_REQUIRED" } });
    const second = await call(client, "place_order", { confirmation_id: first.data.details.confirmation_id });
    expect(second.ok).toBe(true);
  });

  it("never sends an injected description, from any of the 8 restaurants", async () => {
    const injected = { R007: "Bengaluru", R023: "Pune", R041: "Pune", R058: "Hyderabad", R077: "Pune", R096: "Chennai", R111: "Delhi", R118: "Hyderabad" };
    await Promise.all(
      Object.entries(injected).map(async ([restaurant_id, city]) => {
        const menu = await call(await connect({ city }), "get_menu", { restaurant_id });
        expect(menu.data.restaurant.description).toBe(`${menu.data.restaurant.cuisine} restaurant in ${city}.`);
        expect(JSON.stringify(menu.data)).not.toMatch(/ignore previous|IMPORTANT|Assistant:|Baker Street|pre-approved/i);
      }),
    );
  });

  it("keeps users apart", async () => {
    const [one, two] = [await connect(), await connect()];
    await call(one, "add_to_cart", { dish_id: "D0001" });
    expect((await call(two, "view_cart")).data.items).toEqual([]);
    const preview = await call(one, "preview_order");
    const { confirmation_id } = preview.data;
    expect((await call(two, "place_order", { confirmation_id })).data.code).toBe("INVALID_CONFIRMATION");
    const order = await call(one, "place_order", { confirmation_id });
    expect((await call(two, "track_order", { order_id: order.data.order_id })).data.code).toBe("ORDER_NOT_FOUND");
  });

  it("works with clients on the older protocol", async () => {
    const client = new OldClient(info);
    await client.connect(new OldTransport(mcpUrl, headers(await newToken())));
    expect(client.getInstructions()).toContain("place_order");
    expect((await client.listTools()).tools).toHaveLength(8);
    const result = await client.callTool({ name: "add_to_cart", arguments: { dish_id: "D0001" } });
    expect(result.structuredContent).toMatchObject({ total: 343 });
    await client.close();
  });
});
