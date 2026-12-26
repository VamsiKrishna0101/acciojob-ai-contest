"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type VoiceLanguage = "en-IN" | "hi-IN";

/** Speech in and out with the browser's own engines: no extra key, no audio stored by us. */
export function useVoice(onHeard: (text: string) => void) {
  const [canListen, setCanListen] = useState(false);
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState("");
  const [problem, setProblem] = useState("");
  const recogniser = useRef<any>(null);
  const callback = useRef(onHeard);
  useEffect(() => {
    callback.current = onHeard;
  });

  useEffect(() => {
    setCanListen("SpeechRecognition" in window || "webkitSpeechRecognition" in window);
    return () => {
      recogniser.current?.abort();
      window.speechSynthesis?.cancel();
    };
  }, []);

  const listen = useCallback((language: VoiceLanguage) => {
    const Recognition = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition;
    window.speechSynthesis?.cancel(); // Don't let Genie hear itself.
    const next = new Recognition();
    next.lang = language;
    next.interimResults = true;
    let text = "";
    next.onresult = (event: any) => {
      text = Array.from(event.results as any[], (result) => result[0].transcript).join("");
      setHeard(text);
    };
    next.onerror = (event: any) => {
      if (event.error === "not-allowed") setProblem("Allow the microphone in your browser to talk to Genie.");
      else if (event.error === "no-speech") setProblem("Genie didn't hear anything. Tap the mic and try again.");
      else if (event.error !== "aborted") setProblem("Voice is not available right now. You can type instead.");
    };
    next.onend = () => {
      setListening(false);
      setHeard("");
      if (text.trim()) callback.current(text.trim());
    };
    recogniser.current = next;
    setProblem("");
    setListening(true);
    next.start();
  }, []);

  const stop = useCallback(() => recogniser.current?.stop(), []);

  const speak = useCallback((text: string, language: VoiceLanguage) => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const speech = new SpeechSynthesisUtterance(text.replace(/[*_#]/g, "").replace(/₹\s?([\d,]+)/g, "$1 rupees"));
    speech.lang = /[\u0900-\u097F]/.test(text) ? "hi-IN" : language;
    window.speechSynthesis.speak(speech);
  }, []);

  const hush = useCallback(() => window.speechSynthesis?.cancel(), []);

  return { canListen, listening, heard, problem, listen, stop, speak, hush };
}
