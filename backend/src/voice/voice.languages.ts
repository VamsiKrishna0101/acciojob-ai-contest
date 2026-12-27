import { replyLanguage } from "../agent/agent.language.js";

// Genie answers in the language it was asked in. English, Hindi and Hinglish are the main ones.

const MAIN_VOICE = "ishita_enhi_customer";

/** More languages, each found by its script, with a voice that Sarvam made for it. */
const MORE = [
  { code: "bn-IN", script: /\p{Script=Bengali}/u, voice: "roopa_bn_conversational" },
  { code: "gu-IN", script: /\p{Script=Gujarati}/u, voice: "pooja_gu_customer" },
  { code: "kn-IN", script: /\p{Script=Kannada}/u, voice: "chaitra_kn_conversation" },
  { code: "pa-IN", script: /\p{Script=Gurmukhi}/u, voice: "anand_pa_customer" },
  { code: "ta-IN", script: /\p{Script=Tamil}/u, voice: "vijay_ta_narration" },
  { code: "te-IN", script: /\p{Script=Telugu}/u, voice: "kavitha_te_conversation" },
];
const MIN_CERTAINTY = 0.8;
const SHORT_ANSWER_WORDS = 3;

export interface Spoken {
  code: string;
  voice: string;
  /** Hindi in Latin letters. Sarvam reads it best when it is written in Devanagari. */
  isHinglish: boolean;
}

/** How to say a text out loud. */
export function spokenLanguage(text: string): Spoken {
  const other = MORE.find(({ script }) => script.test(text));
  if (other) return { ...other, isHinglish: false };
  const language = replyLanguage([text]);
  const isHindi = language === "hindi" || language === "hinglish";
  return { code: isHindi ? "hi-IN" : "en-IN", voice: MAIN_VOICE, isHinglish: language === "hinglish" };
}

/**
 * Speech arrives in Latin letters, which is how people type Hindi. For the languages above, their
 * own script is better: Genie then knows the language. A short answer is too little to be sure of it.
 */
export function ownScript(text: string, code = "", certainty = 0): string | undefined {
  const isClear = certainty >= MIN_CERTAINTY && text.split(/\s+/).length > SHORT_ANSWER_WORDS;
  if (!isClear || replyLanguage([text]) === "hinglish") return undefined;
  return MORE.find((language) => language.code === code)?.code;
}
