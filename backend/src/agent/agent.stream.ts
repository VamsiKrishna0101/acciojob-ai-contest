import { ReadableStream } from "node:stream/web";
import type { createOpenAICompatible } from "@ai-sdk/openai-compatible";

export type Model = ReturnType<ReturnType<typeof createOpenAICompatible>["chatModel"]>;
export type ModelOptions = Parameters<Model["doStream"]>[0];
type ModelStream = Awaited<ReturnType<Model["doStream"]>>["stream"];

const MAX_BREAKS = 2;
/** The end of a text that may not be complete: half a word, with the dash of its list item. */
const UNFINISHED = /(?:(?<=^|\n)- )?\S*$/;

/**
 * Sometimes a model breaks off in the middle of a sentence. The words are already on the
 * user's screen, so another model gets them and writes the rest.
 */
export const finishBrokenReply = (stream: ModelStream, askForRest: (written: string) => Promise<ModelStream>) =>
  ReadableStream.from(readAll(stream, askForRest)) as unknown as ModelStream;

async function* readAll(stream: ModelStream, askForRest: (written: string) => Promise<ModelStream>) {
  let written = "";
  let unfinished = "";
  let textId: string | null = null;
  let usesTools = false;
  let isRest = false;

  for (let breaks = 0; ; breaks++) {
    let error: unknown;
    try {
      if (breaks > 0) stream = await askForRest(written);
      for await (const part of stream) {
        if (part.type === "error") throw part.error;
        if (part.type === "text-start") {
          if (textId === null) yield part;
          textId ??= part.id;
        } else if (part.type === "text-delta") {
          // The rest comes after a space or a new line, so it needs no space of its own.
          const text = unfinished + (isRest ? part.delta.replace(/^ +/, "") : part.delta);
          if (text) isRest = false;
          const delta = text.slice(0, text.search(UNFINISHED));
          unfinished = text.slice(delta.length);
          written += delta;
          if (delta) yield { ...part, id: textId!, delta };
        } else if (part.type !== "text-end" && !(breaks > 0 && part.type === "stream-start")) {
          // Something else begins, so the text is complete.
          if (textId !== null && part.type !== "response-metadata" && part.type !== "raw") {
            if (unfinished) yield { type: "text-delta" as const, id: textId, delta: unfinished };
            yield { type: "text-end" as const, id: textId };
            [textId, unfinished] = [null, ""];
          }
          usesTools ||= part.type.startsWith("tool");
          yield part;
        }
      }
      return;
    } catch (cause) {
      error = cause;
    }
    // A tool may already be running, and that must not happen twice.
    if (usesTools || breaks === MAX_BREAKS) {
      yield { type: "error" as const, error };
      return;
    }
    unfinished = "";
    isRest = written !== "";
  }
}

/** Asks for the rest of a reply. If nothing was written yet, it is the same question again. */
export function forTheRest(options: ModelOptions, written: string): ModelOptions {
  if (!written.trim()) return options;
  const lastWords = written.trim().split(/\s+/).slice(-6).join(" ");
  return {
    ...options,
    toolChoice: options.tools?.length ? { type: "none" } : undefined,
    prompt: [
      ...options.prompt,
      { role: "assistant", content: [{ type: "text", text: written }] },
      {
        role: "user",
        content: [
          {
            type: "text",
            text: `(Your last message broke off after "${lastWords}". Finish that sentence, then write the rest of the message. Repeat nothing.)`,
          },
        ],
      },
    ],
  };
}
