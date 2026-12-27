// Finds the reply language in code. When this was left to the prompt, an example in
// Hinglish made the model answer 13 of 69 English messages in Hinglish.

const HINGLISH =
  /\b(kuch|kya|hai|hain|chahiye|chahie|mujhe|mujhko|mera|meri|mere|hum|aur|nahi|nahin|haan|karo|kardo|kar do|dikhao|dikhaiye|batao|bataiye|dijiye|kijiye|bhai|yaar|khana|khane|teekha|tikha|meetha|sasta|jaldi|thoda|zyada|andar|abhi|aaj|theek|thik|mangwao|mangwa|bhej|koi|accha|achha|bhook|bhookh|bhukh|kitna|kitne|ruko|chalega|yeh|yahan|aap|aapka|aapke|aapki|liye|sirf|kar doon|doon|rupaye|raha|rahi|wala|wali)\b/i;
const SHORT_ANSWER_WORDS = 3;

export type ReplyLanguage = "english" | "hinglish" | "hindi" | "other";

/** `texts` are the user's messages, oldest first. */
export function replyLanguage(texts: readonly string[]): ReplyLanguage {
  for (const text of texts.toReversed()) {
    if (text.startsWith("I’ll take the ")) continue; // Tapped in the web app, not typed.
    if (/\p{Script=Devanagari}/u.test(text)) return "hindi";
    if (HINGLISH.test(text)) return "hinglish";
    if (/[^\P{L}\p{Script=Latin}]/u.test(text)) return "other";
    // "yes" or "make it two" keeps the language of the messages before it.
    if (text.trim().split(/\s+/).length > SHORT_ANSWER_WORDS) return "english";
  }
  return "english";
}
