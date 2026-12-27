import type { EngineOptions, VoiceEngine } from "./engine";

export type VoiceLanguage = "en-IN" | "hi-IN";

const recognition = () => (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition;
export const canRecognise = () => Boolean(recognition());

interface BrowserOptions extends EngineOptions {
  /** The browser has to be told what it will hear. */
  language: VoiceLanguage;
}

/** Its errors, as the ones that `getUserMedia` gives. */
const MICROPHONE_ERRORS: Record<string, string> = {
  "not-allowed": "NotAllowedError",
  "audio-capture": "NotFoundError",
};

/** The browser's own speech engines. They need no key, but know Indian names and Hinglish less well. */
export function browserVoice({
  signal,
  language,
  onLevel,
  onListening,
  onSpeech,
  onWords,
  onSpoken,
}: BrowserOptions): VoiceEngine {
  let finish = () => {};
  return {
    finish: () => finish(),

    listen: () =>
      new Promise((resolve, reject) => {
        signal.throwIfAborted();
        const recogniser = new (recognition())();
        recogniser.lang = language;
        recogniser.interimResults = true;
        let text = "";
        finish = () => recogniser.stop();
        recogniser.onstart = () => onListening();
        // It doesn't tell how loud the user is, only that they speak.
        recogniser.onspeechstart = () => {
          onLevel(0.5);
          onSpeech();
        };
        recogniser.onspeechend = () => onLevel(0);
        recogniser.onresult = (event: any) => {
          text = Array.from(event.results as any[], (result) => result[0].transcript).join("");
          onWords(text);
        };
        recogniser.onerror = (event: any) => {
          if (event.error === "no-speech") return; // onend comes next.
          const name = MICROPHONE_ERRORS[event.error];
          reject(name ? new DOMException("", name) : new Error(event.error));
        };
        recogniser.onend = () => {
          onLevel(0);
          if (text.trim()) onSpoken();
          resolve(text.trim());
        };
        signal.addEventListener("abort", () => (recogniser.abort(), reject(signal.reason)), { once: true });
        recogniser.start();
      }),

    speak: (text) =>
      new Promise((resolve, reject) => {
        signal.throwIfAborted();
        if (!("speechSynthesis" in window)) return resolve();
        const speech = new SpeechSynthesisUtterance(text.replace(/[*_#]/g, "").replace(/₹\s?([\d,]+)/g, "$1 rupees"));
        speech.lang = /\p{Script=Devanagari}/u.test(text) ? "hi-IN" : language;
        speech.onend = speech.onerror = () => resolve();
        signal.addEventListener("abort", () => (speechSynthesis.cancel(), reject(signal.reason)), { once: true });
        speechSynthesis.cancel();
        speechSynthesis.speak(speech);
      }),
  };
}
