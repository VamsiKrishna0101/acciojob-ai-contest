import { spokenLanguage } from "./voice.languages.js";

// Genie writes for the screen. This turns a reply into something to say out loud.

/** Nobody listens to more than this. It also limits what one reply can cost. */
const MAX_LENGTH = 500;

export function toSpokenText(reply: string) {
  const language = spokenLanguage(reply);
  const rupees = language.code === "en-IN" ? "rupees" : language.isHinglish ? "rupaye" : "रुपये";
  const text = reply
    .replace(/[*_#`]/g, "")
    .replace(/\p{Extended_Pictographic}\uFE0F?/gu, "")
    // Each line of a list becomes a sentence, so there is a pause after it.
    .split("\n")
    .map((line) => line.replace(/^\s*([-•]|\d+\.)\s+/, "").trim())
    .filter(Boolean)
    .map((line) => (/[.!?:,।]$/.test(line) ? line : `${line}.`))
    .join(" ")
    // Sarvam knows the word for ₹ in the other languages.
    .replace(/₹\s?([\d,]*\d)/g, (price, amount: string) =>
      /^(en|hi)/.test(language.code) ? `${amount.replaceAll(",", "")} ${rupees}` : price,
    )
    .replace(/\s+/g, " ");
  return { ...language, text: shorten(text) };
}

/** Leaves out sentences in the middle, never the last one: that is the question for the user. */
function shorten(text: string): string {
  if (text.length <= MAX_LENGTH) return text;
  const sentences = text.split(/(?<=[.!?।])\s+/);
  const last = sentences.pop()!.slice(-MAX_LENGTH / 2);
  let start = "";
  for (const sentence of sentences) {
    if (start.length + sentence.length + last.length + 1 > MAX_LENGTH) break;
    start += `${sentence} `;
  }
  return start + last;
}
