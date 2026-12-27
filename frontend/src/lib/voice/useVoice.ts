"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { browserVoice, canRecognise, type VoiceLanguage } from "./browserVoice";
import { openAudio, type VoiceEngine } from "./engine";
import { canUseMicrophone, sarvamVoice } from "./sarvamVoice";

/** Whose turn it is. "off": there is no conversation by voice. */
export type Phase = "off" | "listening" | "thinking" | "talking";

export type Voice = ReturnType<typeof useVoice>;

/**
 * A conversation by voice: listen, ask Genie, say the answer, and listen again until the user
 * stops it or says nothing. `ask` sends the words to the chat, so everything the chat does
 * to keep an order safe is done here too.
 */
export function useVoice({ hasSarvam, ask }: { hasSarvam: boolean; ask: (text: string) => Promise<string> }) {
  const [phase, setPhase] = useState<Phase>("off");
  const [problem, setProblem] = useState("");
  const [words, setWords] = useState("");
  const [language, setLanguage] = useState<VoiceLanguage>("en-IN");
  const [sarvamWorks, setSarvamWorks] = useState(hasSarvam);
  const [canTalk, setCanTalk] = useState(false);
  const meter = useRef<HTMLDivElement>(null);
  const run = useRef<AbortController | null>(null);
  const latest = useRef({ ask, language, sarvamWorks });
  useEffect(() => {
    latest.current = { ask, language, sarvamWorks };
  });
  useEffect(() => setCanTalk((sarvamWorks && canUseMicrophone()) || canRecognise()), [sarvamWorks]);

  const stop = useCallback(() => {
    run.current?.abort();
    run.current = null;
    setPhase("off");
    setWords("");
  }, []);
  useEffect(() => () => run.current?.abort(), []);

  /** Runs one conversation, or one reply that is read aloud. A new one ends the one before. */
  const begin = useCallback(
    async (
      work: (engines: { sarvam: VoiceEngine | null; browser: VoiceEngine }, signal: AbortSignal) => Promise<void>,
    ) => {
      stop();
      setProblem("");
      openAudio();
      const controller = new AbortController();
      run.current = controller;
      const { signal } = controller;
      const options = {
        signal,
        onLevel: (level: number) => meter.current?.style.setProperty("--level", level.toFixed(2)),
        onSpoken: () => setPhase("thinking"),
      };
      const browser = browserVoice({ ...options, language: latest.current.language, onWords: setWords });
      const sarvam = latest.current.sarvamWorks && canUseMicrophone() ? sarvamVoice(options) : null;
      try {
        await work({ sarvam, browser }, signal);
      } catch (error) {
        if (!signal.aborted) setProblem(explain(error));
      }
      if (run.current === controller) stop(); // Also closes the microphone.
    },
    [stop],
  );

  /** Uses Sarvam. If it fails, the browser takes over, for the rest of the visit. */
  const either = useCallback(
    async <T>(
      sarvam: VoiceEngine | null,
      signal: AbortSignal,
      use: (engine: VoiceEngine) => Promise<T>,
      spare: () => Promise<T>,
    ) => {
      if (!sarvam || !latest.current.sarvamWorks) return spare();
      try {
        return await use(sarvam);
      } catch (error) {
        if (signal.aborted || isAboutMicrophone(error)) throw error;
        latest.current.sarvamWorks = false;
        setSarvamWorks(false);
        setProblem("Genie's own voice is not available right now, so this is your browser's.");
        return spare();
      }
    },
    [],
  );

  /** Starts to listen. With `said`, that is the first thing the user said. */
  const talk = useCallback(
    (said?: string) =>
      begin(async ({ sarvam, browser }, signal) => {
        for (let text = said; !signal.aborted; text = undefined) {
          if (!text) {
            setPhase("listening");
            text = await either(
              sarvam,
              signal,
              (engine) => engine.listen(),
              async () => {
                if (!canRecognise()) throw new Error("No speech recognition");
                setPhase("listening");
                return browser.listen();
              },
            );
          }
          if (!text) return setProblem("Genie didn't hear anything. Tap Talk to go on.");
          setPhase("thinking");
          const reply = await latest.current.ask(text);
          if (!reply || signal.aborted) return; // The chat says what went wrong.
          setPhase("talking");
          await either(
            sarvam,
            signal,
            (engine) => engine.speak(reply),
            () => browser.speak(reply),
          );
        }
      }),
    [begin, either],
  );

  /** Reads one reply aloud, without a conversation. */
  const read = useCallback(
    (text: string) =>
      begin(({ sarvam, browser }, signal) =>
        either(
          sarvam,
          signal,
          (engine) => engine.speak(text),
          () => browser.speak(text),
        ),
      ),
    [begin, either],
  );

  return {
    phase,
    problem,
    words,
    meter,
    canTalk,
    talk,
    read,
    stop,
    language,
    setLanguage,
    needsLanguage: !sarvamWorks,
  };
}

const isAboutMicrophone = (error: unknown) =>
  error instanceof DOMException && ["NotAllowedError", "NotFoundError", "NotReadableError"].includes(error.name);

function explain(error: unknown): string {
  if (!isAboutMicrophone(error)) return "Voice is not available right now. You can type instead.";
  return (error as DOMException).name === "NotAllowedError"
    ? "Allow the microphone in your browser to talk to Genie."
    : "Genie can't use your microphone. Check that it is connected and not in use by another app.";
}
