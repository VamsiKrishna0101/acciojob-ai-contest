// Finds the reply language in code. When this was left to the prompt, an example in
// Hinglish made the model answer 13 of 69 English messages in Hinglish.

const HINGLISH =
  /\b(kuch|kya|hai|hain|chahiye|chahie|mujhe|mujhko|mera|meri|mere|hum|aur|nahi|nahin|haan|karo|kardo|kar do|dikhao|batao|bhai|yaar|khana|khane|teekha|tikha|meetha|sasta|jaldi|thoda|zyada|andar|abhi|aaj|theek|thik|mangwao|mangwa|bhej|koi|accha|achha|bhook|kitna|kitne|ruko|chalega)\b/i;
const SHORT_ANSWER_WORDS = 3;

/** `texts` are the user's messages, oldest first. */
export function replyLanguage(texts: readonly string[]): string {
  for (const text of texts.toReversed()) {
    if (/\p{Script=Devanagari}/u.test(text)) return "Hindi in Devanagari script";
    if (HINGLISH.test(text)) return 'Hinglish (Hindi in Latin letters). To ask for the yes, say "Order kar doon?"';
    if (/[^\P{L}\p{Script=Latin}]/u.test(text)) return "the language and script of their last message";
    // "yes" or "make it two" keeps the language of the messages before it.
    if (text.trim().split(/\s+/).length > SHORT_ANSWER_WORDS) return "English";
  }
  return "English";
}
