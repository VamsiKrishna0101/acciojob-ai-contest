import { pendingPreview, textOf, toolCallsOf, type ChatMessage } from "./types";

const WORDS = {
  english: {
    milder: "Less spicy",
    cheaper: "Under ₹200",
    faster: "Something faster",
    two: "Make it two",
    other: "Show me something else",
  },
  hinglish: {
    milder: "Kam teekha",
    cheaper: "₹200 se kam",
    faster: "Jaldi aane wala",
    two: "Do kar do",
    other: "Kuch aur dikhao",
  },
  hindi: {
    milder: "कम तीखा",
    cheaper: "₹200 से कम",
    faster: "जल्दी आने वाला",
    two: "दो कर दो",
    other: "कुछ और दिखाओ",
  },
};
const CHEAP = 200;
const CUISINES = /Biryani|Chinese|Desserts|Healthy|North Indian|Seafood|South Indian|Street Food/g;

/** Answers that fit Genie's last message. A tap sends the text, like typing it. */
export function quickAnswers(message: ChatMessage | undefined): string[] {
  if (message?.role !== "assistant") return [];
  const language = message.metadata?.language ?? "english";
  const words = WORDS[language === "other" ? "english" : language];

  const preview = pendingPreview(message);
  if (preview) {
    const isSingle = preview.items.length === 1 && preview.items[0].quantity === 1;
    return [isSingle && !preview.isSecond ? words.two : "", words.other].filter(Boolean);
  }
  const calls = toolCallsOf(message);
  const search = calls.at(-1);
  if (search?.name === "search_restaurants" && search.output?.restaurants?.length) {
    const { min_spice, max_price, max_eta_minutes, sort_by } = search.input;
    return [
      min_spice >= 3 && words.milder,
      !(max_price <= CHEAP) && words.cheaper,
      !max_eta_minutes && sort_by !== "eta" && words.faster,
    ].filter((word) => typeof word === "string");
  }
  // A question like "South Indian or Chinese?" is answered with one of the two.
  const isQuestion = calls.length === 0 || search?.output?.no_match;
  return isQuestion ? [...new Set(textOf(message).match(CUISINES))] : [];
}
