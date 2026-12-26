// Pages other than the chat can give Genie something to say. It travels in session
// storage and not in the URL, so a link from outside can't put words in the user's mouth.
const KEY = "say-to-genie";

export function leaveForGenie(text: string) {
  sessionStorage.setItem(KEY, text);
}

/** Can be taken only once, so a reload doesn't say it again. */
export function takeForGenie(): string | null {
  const text = sessionStorage.getItem(KEY);
  sessionStorage.removeItem(KEY);
  return text;
}
