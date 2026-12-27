// Tries a deployed project the way a stranger would, and says what works. Needs only Node 22:
// node check-live.mjs https://<backend address> https://<web address>

const [backend, web] = process.argv.slice(2).map((url) => url.replace(/\/$/, ""));
if (!backend) {
  console.error("Use: node check-live.mjs https://<backend address> https://<web address>");
  process.exit(1);
}

let failures = 0;
async function check(name, work) {
  const start = Date.now();
  try {
    const details = await work();
    console.log(`ok      ${name}${details ? `: ${details}` : ""} (${((Date.now() - start) / 1000).toFixed(1)} s)`);
  } catch (error) {
    failures++;
    console.log(`FAILED  ${name}: ${error.message}`);
  }
}
const expect = (isTrue, message) => {
  if (!isTrue) throw new Error(message);
};

let token;
const post = (path, body, headers = {}) =>
  fetch(backend + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(90_000), // A free server first has to wake up.
  });

async function mcp(method, params = {}) {
  const response = await post(
    "/mcp",
    { jsonrpc: "2.0", id: 1, method, params },
    { Accept: "application/json, text/event-stream", "MCP-Protocol-Version": "2025-06-18" },
  );
  expect(response.ok, `status ${response.status}`);
  const text = await response.text();
  const message = JSON.parse(text.startsWith("{") ? text : text.match(/^data: (.*)$/m)[1]);
  expect(!message.error, message.error?.message);
  return message.result;
}
async function use(name, args = {}) {
  const result = await mcp("tools/call", { name, arguments: args });
  expect(!result.isError, result.content?.[0]?.text);
  return result.structuredContent;
}

await check("The backend answers", async () => {
  const response = await fetch(`${backend}/health`, { signal: AbortSignal.timeout(90_000) });
  expect(response.ok, `status ${response.status}`);
});
await check("A test user gets a token", async () => {
  const profile = { diet: "veg", allergens: ["peanut"], city: "Bengaluru", budget: 500 };
  ({ token } = await (await post("/api/eval/token", profile)).json());
  expect(token, "no token came back");
});
await check("MCP refuses a wrong token", async () => {
  const { status } = await post("/mcp", {}, { Authorization: "Bearer wrong" });
  expect(status === 401, `status ${status}`);
});
await check("MCP has its 8 tools", async () => {
  const { tools } = await mcp("tools/list");
  expect(tools.length === 8, `${tools.length} tools`);
});
let order;
await check("An order goes through, and only with a real confirmation", async () => {
  const { restaurants } = await use("search_restaurants", { max_price: 300 });
  const dish = restaurants.filter((one) => one.is_open).flatMap((one) => one.dishes)[0];
  expect(dish, "no open restaurant was found");
  await use("add_to_cart", { dish_id: dish.id, quantity: 1 });
  const { confirmation_id } = await use("preview_order");
  const fake = await use("place_order", { confirmation_id: "made-up" }).catch(() => null);
  expect(!fake, "an order was placed with a made-up confirmation");
  order = await use("place_order", { confirmation_id });
  return `${dish.name}, ₹${dish.price}`;
});
await check("The order can be tracked and cancelled", async () => {
  await use("track_order");
  await use("cancel_order", { order_id: order.order_id ?? order.id });
});
await check("Genie answers", async () => {
  const { conversationId } = await (await post("/api/chat/new", {})).json();
  const response = await post("/api/chat", {
    conversationId,
    message: "Hi Genie, what can you do? One short sentence.",
  });
  expect(response.ok, `status ${response.status}`);
  const text = [...(await response.text()).matchAll(/"type":"text-delta".*?"delta":("(?:[^"\\]|\\.)*")/g)];
  const reply = text.map(([, part]) => JSON.parse(part)).join("");
  expect(reply, "no words came back. Is LLM_API_KEY set on the backend?");
  return reply.slice(0, 90);
});
await check("Genie has its Sarvam voice", async () => {
  const headers = { Authorization: `Bearer ${token}` };
  const { sarvam } = await (await fetch(`${backend}/api/voice`, { headers })).json();
  expect(sarvam, "the browser's voice is used. Is SARVAM_API_KEY set on the backend?");
});
if (web) {
  await check("The web app opens", async () => {
    const response = await fetch(`${web}/login`);
    expect(response.ok, `status ${response.status}`);
  });
  await check("The web app reaches the backend", async () => {
    const response = await fetch(`${web}/api/profile`);
    expect(response.status === 401, `status ${response.status}. Is BACKEND_URL set on the web app?`);
  });
}

console.log(failures ? `\n${failures} checks failed.` : `\nEverything works. MCP server: ${backend}/mcp`);
process.exit(failures ? 1 : 0);
