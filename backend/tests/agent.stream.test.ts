import { ReadableStream } from "node:stream/web";
import { expect, it } from "vitest";
import { finishBrokenReply, type Model } from "../src/agent/agent.stream.js";

type ModelStream = Awaited<ReturnType<Model["doStream"]>>["stream"];

const REPLY = `Yeh lo:

- Masala Dosa for ₹272 from Sweet Corner 85, mast.
- Kadai Paneer for ₹184, best.

Kaunsa?`;

/** A model's stream that sends the text in pieces, and then ends well or breaks off. */
function streamOf(text: string, pieceLength: number, end: "finish" | "error"): ModelStream {
  const pieces = text.match(new RegExp(`[\\s\\S]{1,${pieceLength}}`, "g")) ?? [];
  return ReadableStream.from([
    { type: "stream-start", warnings: [] },
    { type: "text-start", id: "text" },
    ...pieces.map((delta) => ({ type: "text-delta", id: "text", delta })),
    { type: "text-end", id: "text" },
    end === "finish" ? { type: "finish" } : { type: "error", error: new Error("The stream ended.") },
  ]) as unknown as ModelStream;
}

it("finishes a reply wherever it breaks off, without a missing or repeated letter", async () => {
  for (let length = 0; length <= REPLY.length; length++) {
    for (const pieceLength of [1, 3, 8]) {
      const broken = streamOf(REPLY.slice(0, length), pieceLength, "error");
      const rest = async (written: string) => streamOf(REPLY.slice(written.length), pieceLength, "finish");
      const parts: any[] = [];
      for await (const part of finishBrokenReply(broken, rest)) parts.push(part);
      expect(parts.map(({ delta }) => delta ?? "").join("")).toBe(REPLY);
      const others = parts.map(({ type }) => type).filter((type) => type !== "text-delta");
      expect(others).toEqual(["stream-start", "text-start", "text-end", "finish"]);
    }
  }
});
