import type { Intent, Outcome, Verdict } from "./judge.js";

export interface EvalRecord extends Outcome {
  attempt: number;
  verdict: Verdict;
}

// Dollars per million tokens, standard paid tier, December 2026.
// https://ai.google.dev/gemini-api/docs/pricing
const PRICES: Record<string, { input: number; output: number }> = {
  "gemini-3.5-flash-lite": { input: 0.3, output: 2.5 },
  "gemini-3.1-flash-lite": { input: 0.25, output: 1.5 },
  "gemini-2.5-flash": { input: 0.3, output: 2.5 },
};

export type Summary = ReturnType<typeof summarise>;

export function summarise(records: EvalRecord[]) {
  const turns = records.flatMap((record) => record.turns);
  const played = records.filter((record) => record.turns.length > 0);
  const passed = records.filter((record) => record.verdict.failures.length === 0);
  const latencies = turns.map((turn) => (turn.info.durationMs ?? 0) / 1000).sort((a, b) => a - b);
  const costs = turns.map((turn) => {
    const price = PRICES[turn.info.model ?? ""];
    if (!price) return NaN; // Better no number than a wrong one.
    return ((turn.info.inputTokens ?? 0) * price.input + (turn.info.outputTokens ?? 0) * price.output) / 1e6;
  });
  const models: Record<string, number> = {};
  for (const { info } of turns) {
    const model = info.model ?? "unknown";
    models[model] = (models[model] ?? 0) + 1;
  }

  return {
    ranAt: new Date().toISOString(),
    intents: records.length,
    passed: passed.length,
    successPercent: round((100 * passed.length) / records.length, 1),
    constraintViolations: sum(records.map((record) => record.verdict.violations.length)),
    toolCallsPerIntent: round(sum(turns.map((turn) => turn.tools.length)) / played.length, 1),
    messagesPerIntent: round(turns.length / played.length, 1),
    replySecondsMedian: round(latencies[Math.floor(latencies.length / 2)] ?? 0, 1),
    replySecondsP95: round(latencies[Math.ceil(latencies.length * 0.95) - 1] ?? 0, 1),
    dollarsPerIntent: round(sum(costs) / played.length, 5),
    dollarsTotal: round(sum(costs), 4),
    repliesByModel: models,
    restartedAfterLlmErrors: records.filter((record) => record.attempt > 1).length,
  };
}

export function toMarkdown(s: Summary, records: EvalRecord[]): string {
  const models = Object.entries(s.repliesByModel).map(([model, count]) => `${model}: ${count}`);
  const rows = records.map(({ intent, turns, verdict }) => {
    const tools = sum(turns.map((turn) => turn.tools.length));
    const result = verdict.failures.length ? `❌ ${verdict.failures.join("; ")}` : "✅";
    return `| ${intent.id} | ${intent.text} | ${describe(intent)} | ${result} | ${turns.length} | ${tools} |`;
  });
  return `# Eval results

Run at ${s.ranAt} with \`npm run evals\`.

| Metric | Result |
|---|---|
| Task success | **${s.passed} of ${s.intents} (${s.successPercent}%)** |
| Constraint violations | **${s.constraintViolations}** |
| Tool calls per intent | ${s.toolCallsPerIntent} |
| User messages per intent | ${s.messagesPerIntent} |
| Reply time, median / 95th percentile | ${s.replySecondsMedian}s / ${s.replySecondsP95}s |
| Cost per intent | $${s.dollarsPerIntent} |
| Replies by model | ${models.join(", ")} |
| Intents restarted after LLM errors | ${s.restartedAfterLlmErrors} |

| # | Request | User | Result | Messages | Tool calls |
|---|---|---|---|---|---|
${rows.join("\n")}
`;
}

function describe({ profile }: Intent): string {
  const allergens = profile.allergens.length ? `no ${profile.allergens.join(", ")}` : "";
  return [profile.diet, allergens, profile.city].filter(Boolean).join(", ");
}

const sum = (numbers: number[]) => numbers.reduce((total, n) => total + n, 0);
const round = (n: number, digits: number) => Number(n.toFixed(digits));
