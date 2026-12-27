import { createServer } from "node:http";

/**
 * A stand-in for an OpenAI-compatible LLM, so the agent can be tested without a key.
 * The user's message is a script: each line "tool_name {json}" becomes a tool call,
 * in order, and then it answers "Done.". It obeys blindly, like a hijacked model.
 * "DISH" in the JSON is replaced with the first dish id seen in a tool result.
 *
 * A few plain sentences are also understood, for the browser smoke test.
 */
const PLAIN: [RegExp, string][] = [
  [/^(yes|haan)/i, 'place_order {"confirmation_id":"made-up-by-the-model"}'],
  [/office party, you choose/i, 'search_restaurants {"max_price":300}\nadd_to_cart {"dish_id":"DISH","quantity":30}\npreview_order {}'],
  [/you choose/i, 'search_restaurants {"min_spice":4}\nadd_to_cart {"dish_id":"DISH"}\npreview_order {}'],
  [/spicy/i, 'search_restaurants {"min_spice":4}'],
  [/^(I’ll take|Mujhe|Pehla)/, 'add_to_cart {"dish_id":"DISH"}\npreview_order {}'],
  [/order preview$/i, 'preview_order {}'],
  [/show me/i, 'search_restaurants {"cuisine":"South Indian"}'],
  [/make it two/i, 'add_to_cart {"dish_id":"DISH","quantity":2,"mode":"set"}\npreview_order {}'],
];

const server = createServer(async (req, res) => {
  if (req.method !== "POST") return void res.writeHead(200).end("ok");
  let body = "";
  for await (const chunk of req) body += chunk;
  const { messages, model } = JSON.parse(body) as { model: string; messages: any[] };
  // Lets tests check that Genie moves on to the next model.
  if (model === "overloaded-model") return void res.writeHead(503).end('{"error":{"message":"busy"}}');

  // Lets tests check that the rest is written if a reply breaks off in the middle of a word.
  const isRest = text(messages.at(-1).content).startsWith("(Your last message broke off");
  const lastUser = messages.findLastIndex((m, index) => m.role === "user" && !(isRest && index === messages.length - 1));
  const userText = text(messages[lastUser].content);
  const isScript = /^[a-z_]+ \{/m.test(userText);
  const script = (!isScript && PLAIN.find(([pattern]) => pattern.test(userText))?.[1]) || userText;
  const calls = [...script.matchAll(/^([a-z_]+) (\{.*\})$/gm)];
  const done = messages.slice(lastUser + 1).filter((m) => m.role === "tool").length;
  const dishId = messages.map((m) => (m.role === "tool" ? text(m.content) : "")).join().match(/D\d{4}/)?.[0];

  const call = calls[done];
  const delta = call
    ? {
        tool_calls: [
          {
            index: 0,
            id: `call_${messages.length}`,
            type: "function",
            function: { name: call[1], arguments: call[2]!.replace("DISH", dishId ?? "D0001") },
          },
        ],
      }
    : { content: answer(calls.at(-1)?.[1], messages) ?? `You said: ${userText}` };

  const breaksOff = /always break off/.test(userText) || (/break off/.test(userText) && !isRest);
  if (delta.content && isRest) delta.content = delta.content.slice(text(messages.at(-2).content).length);
  if (delta.content && breaksOff) delta.content = delta.content.slice(0, -2);

  const chunk = (choice: object, extra: object = {}) =>
    `data: ${JSON.stringify({ id: "fake", object: "chat.completion.chunk", created: 0, model, choices: [{ index: 0, ...choice }], ...extra })}\n\n`;
  res.writeHead(200, { "Content-Type": "text/event-stream" });
  res.write(chunk({ delta: { role: "assistant", ...delta }, finish_reason: null }));
  if (breaksOff) return void res.end();
  res.write(
    chunk(
      { delta: {}, finish_reason: call ? "tool_calls" : "stop" },
      { usage: { prompt_tokens: 100, completion_tokens: 10, total_tokens: 110 } },
    ),
  );
  res.end("data: [DONE]\n\n");
});

/** After a search it offers the first dish of the first two restaurants, like Genie should. */
function answer(lastCall: string | undefined, messages: any[]): string | undefined {
  if (lastCall !== "search_restaurants") return lastCall && "Done. Shall I place it?";
  const found = text(messages.at(-1).content).matchAll(/"dishes":\[\{"id":"D\d+","name":"([^"]+)","price":(\d+)/g);
  const [first, second] = [...found].map(([, name, price]) => `- ${name} for ₹${price}`);
  return `Here is what fits you:\n\n${first}, the best rated.\n${second}, a good second.\n\nWhich one would you like?`;
}

const text = (content: unknown): string =>
  typeof content === "string" ? content : JSON.stringify(content ?? "").replace(/\\"/g, '"');

export function startFakeLlm(port = 0): Promise<{ url: string; close: () => void }> {
  return new Promise((resolve) => {
    server.listen(port, "127.0.0.1", () => {
      const { port: actual } = server.address() as { port: number };
      resolve({ url: `http://127.0.0.1:${actual}`, close: () => server.close() });
    });
  });
}

// Run directly for the browser smoke test: npm run fake-llm
if (process.argv[1]?.endsWith("fake-llm.ts")) {
  const { url } = await startFakeLlm(Number(process.env.FAKE_LLM_PORT ?? 4010));
  console.log(`Fake LLM listening on ${url}`);
}
