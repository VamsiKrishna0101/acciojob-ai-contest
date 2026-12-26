// Words that say nothing about which dish or restaurant is meant.
const FILLER = new Set(["a", "an", "and", "the", "from", "for", "with", "some", "food", "dish", "restaurant"]);

function toWords(text: string): string[] {
  // NFD splits "á" into "a" and an accent, which is then dropped.
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().match(/[a-z]+|\d+/g) ?? [];
}

const singular = (word: string) => (word.length > 3 ? word.replace(/s$/, "") : word);

/** The words of a search that matter, in singular form: "Paneer Biryanis" → paneer, biryani. */
export function searchWords(query: string): string[] {
  return toWords(query)
    .map(singular)
    .filter((word) => !FILLER.has(word));
}

/** True if every search word starts some word of the text. Numbers must match exactly. */
export function matchesAll(words: readonly string[], text: string): boolean {
  const textWords = toWords(text);
  return words.every((word) =>
    textWords.some((candidate) =>
      /^\d/.test(word) ? candidate === word : candidate.startsWith(word),
    ),
  );
}
