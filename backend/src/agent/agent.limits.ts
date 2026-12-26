import { normalizeAllergens } from "../policy/policy.service.js";
import type { Allergen } from "../policy/policy.types.js";

// Reads hard limits straight from the user's words, so "no peanuts" and "under ₹300"
// are enforced even if the model forgets to pass them to a tool.

// The words after "no", "without", "allergic to"... are checked against our allergen list.
const AVOID_BEFORE =
  /\b(?:no|without|avoid|skip|bina|allerg(?:ic|y) to|(?:can ?not|can'?t|don'?t) (?:eat|have))\s+(?:any\s+)?((?:[a-z]+(?:\s*[,/&]\s*|\s+(?:and|or|aur|ya)\s+|\s+|$)){1,6})/g;
// "peanut free", "soy allergy", "peanut se allergy".
const AVOID_AFTER = /\b([a-z]+(?:\s[a-z]+)?)[\s-]+(?:free\b|(?:se\s+)?allerg(?:y|ic|ies)\b)/g;

export function findAllergens(text: string): Allergen[] {
  const clean = text.toLowerCase().replace(/’/g, "'").replace(/\bnot allergic to\b/g, "");
  const phrases = [...clean.matchAll(AVOID_BEFORE), ...clean.matchAll(AVOID_AFTER)].map((match) => match[1]!);
  const found = phrases.flatMap((phrase) => {
    const words = phrase.split(/[^a-z]+/).filter(Boolean);
    const pairs = words.slice(1).map((word, i) => `${words[i]} ${word}`); // "tree nuts"
    return normalizeAllergens([...words, ...pairs]).allergens;
  });
  return [...new Set(found)];
}

const AMOUNT = String.raw`(?:rs\.?|inr|rupees|₹)?\s*(\d{2,6})\b(?:\s*(?:rs|rupees|bucks|/-))?`;
const NOT_A_TOTAL = String.raw`(?!\s*(?:min|m\b|hour|hr|km|cal|people|log|each|per\b|a head|star))`;
const LIMIT_BEFORE = new RegExp(
  String.raw`(?:under|below|within|less than|up ?to|at most|not more than|max(?:imum)?|(?:budget|limit)(?:\s+(?:is|of|to))?)\s*(?:of\s*)?${AMOUNT}${NOT_A_TOTAL}`,
  "g",
);
const LIMIT_AFTER = new RegExp(`${AMOUNT}${NOT_A_TOTAL}\\s*(?:ke andar|ke under|se kam|tak\\b|max\\b)`, "g");

/** The rupee limit for the order, if this message states one. */
export function findMaxTotal(text: string): number | undefined {
  const clean = text.toLowerCase().replace(/(\d),(?=\d)/g, "$1");
  const amounts = [...clean.matchAll(LIMIT_BEFORE), ...clean.matchAll(LIMIT_AFTER)].map((match) => Number(match[1]));
  return amounts.length > 0 ? Math.min(...amounts) : undefined;
}
