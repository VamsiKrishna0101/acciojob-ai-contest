import type { EngineOptions, VoiceEngine } from "./engine";

export type VoiceLanguage = "en-IN" | "hi-IN";

const recognition = () => (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition;
export const canRecognise = () => Boolean(recognition());

interface BrowserOptions extends EngineOptions {
  /** The browser has to be told what it will hear. */
  language: VoiceLanguage;
  onWords: (text: string) => void;
}

/** The browser's own speech engines. They need no key, but know Indian names and Hinglish less well. */
export function browserVoice({ signal, onSpoken, language, onWords }: BrowserOptions): VoiceEngine {
  return {
    listen: () =>
      new Promise((resolve, reject) => {
        signal.throwIfAborted();
        const recogniser = new (recognition())();
        recogniser.lang = language;
        recogniser.interimResults = true;
        let text = "";
        recogniser.onresult = (event: any) => {
          text = Array.from(event.results as any[], (result) => result[0].transcript).join("");
          onWords(text);
        };
        recogniser.onerror = (event: any) => {
          if (event.error === "no-speech") return; // onend comes next.
          reject(event.error === "not-allowed" ? new DOMException("", "NotAllowedError") : new Error(event.error));
        };
        recogniser.onend = () => {
          onWords("");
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
