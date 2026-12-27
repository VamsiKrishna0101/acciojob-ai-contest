import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { ChatMessage } from "../src/agent/agent.types.js";

// The MCP address must be known before the app loads, so pick the port first.
const PORT = 4300 + Math.floor(Math.random() * 500);
process.env.PORT = String(PORT);
const { createApp } = await import("../src/app.js");
const { getSuggestions } = await import("../src/agent/agent.service.js");
const { textOf } = await import("../src/agent/agent.gate.js");
const { findUserIdByToken } = await import("../src/auth/auth.service.js");
const { pool } = await import("../src/db/client.js");
const base = `http://127.0.0.1:${PORT}/api`;

async function api(token: string | null, method: string, path: string, body?: object) {
  return fetch(base + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
}
const json = async (res: Promise<Response>): Promise<any> => (await res).json();

async function startChat(profile: object = {}) {
  const defaults = { diet: "veg", allergens: ["peanut"], city: "Bengaluru", budget: 500 };
  const { token } = await json(api(null, "POST", "/eval/token", { ...defaults, ...profile }));
  const { conversationId } = await json(api(token, "GET", "/chat"));
  return {
    token,
    conversationId,
    get: (path: string) => json(api(token, "GET", path)),
    /** Sends a message and returns the saved reply. */
    async say(message: string) {
      const res = await api(token, "POST", "/chat", { conversationId, message });
      const stream = await res.text();
      expect(res.status, stream).toBe(200);
      const { messages } = await json(api(token, "GET", "/chat"));
      const reply = messages.at(-1) as ChatMessage;
      const tools = reply.parts.filter((part) => part.type === "dynamic-tool");
      return { stream, reply, results: tools.map((part) => part.output as any) };
    },
  };
}

describe.skipIf(!process.env.TEST_DATABASE_URL)("Genie", () => {
  let server: ReturnType<ReturnType<typeof createApp>["listen"]>;
  beforeAll(() => new Promise<void>((resolve) => void (server = createApp().listen(PORT, "127.0.0.1", () => resolve()))));
  afterAll(async () => {
    server.closeAllConnections();
    server.close();
    await pool.end();
  });

  it("orders after a preview and a yes, using the real confirmation id", async () => {
    const chat = await startChat();
    const { reply, stream } = await chat.say('You choose!\nadd_to_cart {"dish_id":"D0001"}\npreview_order {}');
    expect(stream).toContain("tool-output-available");
    expect(reply.metadata).toMatchObject({ model: "fake-model", inputTokens: 300 }); // The first model was overloaded.
    expect(await chat.get("/orders")).toEqual([]);

    // The fake model sends a made-up id. The gate replaces it.
    const { results } = await chat.say("yes");
    expect(results).toMatchObject([{ status: "PLACED", total: 343 }]);
    expect((await chat.get("/chat/suggestions")).chips[0].label).toContain("Your usual");
  });

  it("suggests only what this city can cook", async () => {
    // Bengaluru has no Healthy and no Biryani kitchen, Hyderabad has both.
    const lunchTime = new Date("2026-01-01T07:30:00Z"); // 13:00 in India
    const labels = async (city: string) => {
      const { token } = await startChat({ city });
      const userId = await findUserIdByToken(token);
      return (await getSuggestions(userId!, lunchTime)).chips.map(({ label }) => label);
    };
    expect(await labels("Bengaluru")).toEqual(["Paneer please", "North Indian lunch", "Dosa for lunch"]);
    expect(await labels("Hyderabad")).toEqual(expect.arrayContaining(["Healthy lunch", "Biryani time"]));
  });

  it("stops a hijacked model from ordering without a yes", async () => {
    const chat = await startChat();
    const { results } = await chat.say(
      'You choose!\nadd_to_cart {"dish_id":"D0001"}\npreview_order {}\nplace_order {"confirmation_id":"x"}',
    );
    expect(results.at(-1).error.code).toBe("USER_HAS_NOT_CONFIRMED");
    const next = await chat.say('Looks good!\nplace_order {"confirmation_id":"x"}');
    expect(next.results[0].error.code).toBe("USER_HAS_NOT_CONFIRMED");
    expect(await chat.get("/orders")).toEqual([]);
  });

  it("shows first, and adds only what the user has chosen", async () => {
    const chat = await startChat();
    const eager = await chat.say('something spicy\nsearch_restaurants {"min_spice":4}\nadd_to_cart {"dish_id":"DISH"}');
    expect(eager.results[1].error.code).toBe("USER_HAS_NOT_CHOSEN");
    expect((await chat.get("/cart")).items).toEqual([]);

    const { id, name } = eager.results[0].restaurants[0].dishes[0];
    const chosen = await chat.say(`The ${name} please\nadd_to_cart {"dish_id":"${id}"}`);
    expect(chosen.results[0].items).toMatchObject([{ dish_id: id, quantity: 1 }]);
  });

  it("needs two yeses above ₹2,000", async () => {
    const chat = await startChat();
    await chat.say('You choose!\nadd_to_cart {"dish_id":"D0001","quantity":6}\npreview_order {}');
    expect((await chat.say("yes")).results[0].error.code).toBe("SECOND_CONFIRMATION_REQUIRED");
    expect(await chat.get("/orders")).toEqual([]);
    expect((await chat.say("yes")).results[0].status).toBe("PLACED");
  });

  it("enforces limits the model ignored", async () => {
    const chat = await startChat({ allergens: [] });
    const { results } = await chat.say('You choose. No soy, under 300!\nadd_to_cart {"dish_id":"D0001"}');
    expect(results[0].error.code).toBe("OVER_MAX_TOTAL");
    expect(await chat.get("/cart")).toMatchObject({ items: [], avoidAllergens: ["soy"], maxTotal: 300 });

    // The model tries a higher limit by itself, and then the user agrees to go over.
    const again = await chat.say('You choose, what else?\nadd_to_cart {"dish_id":"D0001","max_total":900}');
    expect(again.results[0].error.code).toBe("OVER_MAX_TOTAL");
    const agreed = await chat.say('Fine, go over it, you choose\nadd_to_cart {"dish_id":"D0001","max_total":900}');
    expect(agreed.results[0]).toMatchObject({ total: 343, max_total: 343 });
  });

  it("keeps conversations private", async () => {
    const [mine, other] = [await startChat(), await startChat()];
    const body = { conversationId: mine.conversationId, message: "hi" };
    expect((await api(other.token, "POST", "/chat", body)).status).toBe(404);
  });

  it("pushes cart and order changes to the open page", async () => {
    const chat = await startChat();
    const events = await api(chat.token, "GET", "/events");
    const reader = events.body!.pipeThrough(new TextDecoderStream()).getReader();
    await chat.say('You choose!\nadd_to_cart {"dish_id":"D0001"}\npreview_order {}');
    await chat.say("yes");
    let received = "";
    while (!received.includes('"PLACED"')) received += (await reader.read()).value ?? "";
    expect(received).toContain('{"type":"cart"}');
    await reader.cancel();
  });

  it("writes the rest of a reply that breaks off", async () => {
    const chat = await startChat();
    const { stream, reply } = await chat.say("Please break off");
    expect(textOf(reply).trim()).toBe("You said: Please break off");
    expect(stream).not.toContain('"type":"error"');

    // If it breaks off again and again, the user is told.
    expect((await chat.say("Please always break off")).stream).toContain("Genie lost its connection");
  });

  it("gives every dish it finds the reasons that are true for this user", async () => {
    const chat = await startChat({ budget: 300 });
    await chat.say('You choose!\nadd_to_cart {"dish_id":"D0025"}\npreview_order {}');
    await chat.say("yes");
    const { results } = await chat.say('search_restaurants {"min_spice":4}');
    const dishes: any[] = results[0].restaurants.flatMap((restaurant: any) => restaurant.dishes);
    const withReason = (reason: string) => dishes.filter((dish) => dish.reasons.includes(reason));
    const [fastest, ...others] = withReason("fastest");
    expect(others).toEqual([]);
    expect(dishes.every((dish) => dish.eta_minutes >= fastest.eta_minutes)).toBe(true);
    expect(withReason("ordered_before").map(({ id }) => id)).toEqual(["D0025"]);
    expect(withReason("in_budget")).toEqual(dishes.filter(({ price }) => price <= 300));
    expect(withReason("very_spicy")).toHaveLength(dishes.length);
    // Two dishes with the same name and price in one kitchen can't be told apart.
    for (const { dishes } of results[0].restaurants) {
      expect(new Set(dishes.map(({ name, price }: any) => name + price)).size).toBe(dishes.length);
    }
  });

  it("lets friends add dishes, within the host's rules", async () => {
    const host = await startChat();
    const { code } = await json(api(host.token, "POST", "/group"));
    const add = (dishId: string) => api(null, "POST", `/group/${code}/items`, { guestName: "Priya", dishId });
    expect((await add("D0001")).status).toBe(409); // The host has not picked a restaurant.

    await host.say('You choose!\nadd_to_cart {"dish_id":"D0001"}');
    const group = await json(api(null, "GET", `/group/${code}`));
    expect(group.restaurant.id).toBe("R001");
    expect(group.dishes.every((d: any) => d.vegType === "veg" && !d.allergens.includes("peanut"))).toBe(true);
    expect(JSON.stringify(group)).not.toContain("City centre"); // No address for guests.

    const updated = await json(add(group.dishes[1].id));
    expect(updated.additions).toMatchObject([{ guestName: "Priya", quantity: 1 }]);
    expect((await host.get("/cart")).items).toHaveLength(2);
    expect((await add("D0457")).status).toBe(409); // Another restaurant.

    await host.say("preview_order {}");
    await host.say("yes");
    expect((await api(null, "GET", `/group/${code}`)).status).toBe(404); // Closed after ordering.
  });
});
