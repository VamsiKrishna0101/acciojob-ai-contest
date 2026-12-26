import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { env } from "../env.js";
import { AppError } from "../middleware/errors.js";

const ANSWER_MUST_START_WITHIN_MS = 15_000;
/** After a failure, such as a rate limit, a model is tried last for this long. */
const REST_MS = 30_000;
const restingUntil = new Map<string, number>();

/** The language model behind Genie: tries each model in LLM_MODELS until one answers. */
export function createModel() {
  if (!env.LLM_API_KEY) {
    throw new AppError(503, "LLM_NOT_CONFIGURED", "Genie is offline: LLM_API_KEY is not set on the server.");
  }
  const provider = createOpenAICompatible({
    name: "llm",
    baseURL: env.LLM_BASE_URL,
    apiKey: env.LLM_API_KEY,
    includeUsage: true,
  });
  return withFallback(env.LLM_MODELS.map((name) => provider.chatModel(name)));
}

type Model = ReturnType<ReturnType<typeof createOpenAICompatible>["chatModel"]>;

function withFallback(models: Model[]) {
  const [first] = models;
  if (!first) throw new Error("LLM_MODELS is empty.");

  async function tryEach<T>(
    options: Parameters<Model["doStream"]>[0],
    call: (model: Model, options: Parameters<Model["doStream"]>[0]) => PromiseLike<T>,
  ): Promise<T> {
    let lastError: unknown;
    const isResting = (model: Model) => Number((restingUntil.get(model.modelId) ?? 0) > Date.now());
    for (const model of models.toSorted((a, b) => isResting(a) - isResting(b))) {
      // The timer only covers the wait for an answer to begin, not a long answer.
      const tooSlow = new AbortController();
      const timer = setTimeout(
        () => tooSlow.abort(new Error(`${model.modelId} did not answer in time.`)),
        ANSWER_MUST_START_WITHIN_MS,
      );
      const signals = [tooSlow.signal, options.abortSignal].filter((signal) => signal !== undefined);
      try {
        return await call(model, { ...options, abortSignal: AbortSignal.any(signals) });
      } catch (error) {
        if (options.abortSignal?.aborted) throw error; // The caller stopped it on purpose.
        lastError = error;
        restingUntil.set(model.modelId, Date.now() + REST_MS);
        const reason = error instanceof Error ? error.message : String(error);
        console.warn(`Model ${model.modelId} failed: ${reason.slice(0, 200)}`);
      } finally {
        clearTimeout(timer);
      }
    }
    throw lastError;
  }

  return {
    specificationVersion: first.specificationVersion,
    provider: first.provider,
    modelId: first.modelId,
    supportedUrls: first.supportedUrls,
    doGenerate: (options: Parameters<Model["doGenerate"]>[0]) =>
      tryEach(options, (model, o) => model.doGenerate(o)),
    doStream: (options: Parameters<Model["doStream"]>[0]) =>
      tryEach(options, (model, o) => model.doStream(o)),
  };
}
