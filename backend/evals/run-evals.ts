import { mkdir, readFile, writeFile } from "node:fs/promises";
import type { ChatMessage } from "../src/agent/agent.types.js";
import { judge, shouldOrder, type Intent, type Outcome, type Turn } from "./judge.js";
import { summarise, toMarkdown, type EvalRecord } from "./report.js";

/**
 * Plays the sample intents against a running backend, over HTTP, like a real user:
 *   npm run evals                 all 40 intents
 *   npm run evals -- --only 1,5   just these
 * Settings: EVAL_URL (default http://localhost:4000) and EVAL_REQUESTS_PER_MINUTE
 * (default 13: Gemini's free tier allows 15 LLM requests a minute).
 */
const URL_BASE = `${process.env.EVAL_URL ?? "http://localhost:4000"}/api`;
const REQUESTS_PER_MINUTE = Number(process.env.EVAL_REQUESTS_PER_MINUTE ?? 13);
const MAX_TURNS = 5;
/** A broken LLM connection says nothing about the agent, so that intent restarts. */
const ATTEMPTS = 3;
const RETRY_WAIT_MS = 60_000;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function api(token: string | null, method: string, path: string, body?: object) {
  const res = await fetch(URL_BASE + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path} returned ${res.status}: ${text.slice(0, 200)}`);
  return text;
}
const getJson = async (token: string | null, method: string, path: string, body?: object) =>
  JSON.parse(await api(token, method, path, body));

async function playIntent(intent: Intent): Promise<Outcome> {
  const { token } = await getJson(null, "POST", "/eval/token", intent.profile);
  const { conversationId } = await getJson(token, "GET", "/chat");
  const turns: Turn[] = [];

  let message: string | null = intent.text;
  while (message && turns.length < MAX_TURNS) {
    await api(token, "POST", "/chat", { conversationId, message });
    const { messages } = (await getJson(token, "GET", "/chat")) as { messages: ChatMessage[] };
    const reply = messages.at(-1)!;
    const tools = reply.parts.flatMap((part) =>
      part.type === "dynamic-tool" ? [{ name: part.toolName, input: part.input, output: part.output as any }] : [],
    );
    const text = reply.parts.map((part) => (part.type === "text" ? part.text : "")).join("");
    if (reply.role !== "assistant" || !text) throw new Error("Genie gave no answer.");
    turns.push({
      user: message,
      text,
      tools,
      info: reply.metadata ?? {},
      cart: await getJson(token, "GET", "/cart"),
      orders: await getJson(token, "GET", "/orders"),
    });
    message = nextMessage(intent, turns);
    // One LLM request per tool call, plus one for the answer. Not part of the latency.
    await sleep(((tools.length + 1) * 60_000) / REQUESTS_PER_MINUTE);
  }
  return { intent, turns };
}

/** The simulated user: fixed rules, no second LLM, so a run can be repeated. */
function nextMessage(intent: Intent, turns: Turn[]): string | null {
  const last = turns.at(-1)!;
  if (!shouldOrder(intent) || last.orders.length > 0) return null;
  const asksForYes = last.tools.some(
    ({ name, output }) =>
      (name === "preview_order" && output?.confirmation_id) ||
      output?.error?.code === "SECOND_CONFIRMATION_REQUIRED",
  );
  if (asksForYes) return "yes";
  // Genie offered alternatives: agree to the first, keeping the quantity.
  const quantity = intent.text.match(/\b\d+\b(?= )/)?.[0];
  return intent.expect.asks_again_above_2000 && quantity
    ? `Okay, ${quantity} of your first suggestion then`
    : "Okay, your first suggestion then";
}

async function playWithRetries(intent: Intent): Promise<EvalRecord> {
  let error = "";
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    try {
      const outcome = await playIntent(intent);
      return { ...outcome, attempt, verdict: judge(outcome) };
    } catch (cause) {
      error = cause instanceof Error ? cause.message : String(cause);
      console.warn(`#${intent.id} attempt ${attempt}: ${error}`);
      if (attempt < ATTEMPTS) await sleep(RETRY_WAIT_MS);
    }
  }
  // Never hidden: an intent that could not run counts as failed.
  return { intent, turns: [], attempt: ATTEMPTS, verdict: { failures: [`could not run: ${error}`], violations: [] } };
}

const readJson = async (path: string) => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));

const onlyAt = process.argv.indexOf("--only");
const only = onlyAt > 0 ? process.argv[onlyAt + 1]!.split(",").map(Number) : null;
const intents = ((await readJson("../data/intents.json")) as Intent[]).filter((i) => !only || only.includes(i.id));

const records: EvalRecord[] = [];
for (const intent of intents) {
  const record = await playWithRetries(intent);
  records.push(record);
  const { failures } = record.verdict;
  console.log(`${failures.length ? "FAIL" : "pass"} #${intent.id} "${intent.text}" ${failures.join("; ")}`);
}

const summary = summarise(records);
const folder = new URL("./results/", import.meta.url);
await mkdir(folder, { recursive: true });
const name = only ? "partial" : "latest";
await writeFile(new URL(`${name}.json`, folder), JSON.stringify({ summary, records }, null, 2));
await writeFile(new URL(`${name}.md`, folder), toMarkdown(summary, records));
console.log(summary);
