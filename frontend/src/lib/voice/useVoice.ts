"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "../api";
import { browserVoice, canRecognise, type VoiceLanguage } from "./browserVoice";
import { openAudio, type VoiceEngine } from "./engine";
import { listMicrophones, type MicrophoneInfo } from "./microphone";
import { isAboutMicrophone, problemOf, shortName, silence, type Problem } from "./problems";
import { canUseMicrophone, sarvamVoice } from "./sarvamVoice";

/** Whose turn it is. "opening": the browser may be asking for the microphone. "off": there is no conversation by voice. */
export type Phase = "off" | "opening" | "listening" | "thinking" | "talking";

export type Voice = ReturnType<typeof useVoice>;

const MICROPHONE = "twiggy-microphone";
/** The whole sentence stays on the screen this long. The user can read what Genie heard, and still close it. */
const READ_MS = 600;

/**
 * A conversation by voice. A tap on Talk opens a screen that listens. Genie then answers in the
 * chat, says the answer, and listens again until the user stops it or says nothing. `ask` sends
 * the words to the chat, so everything the chat does to keep an order safe is done here too.
 */
export function useVoice({ hasSarvam, ask }: { hasSarvam: boolean; ask: (text: string) => Promise<string> }) {
  const [phase, setPhase] = useState<Phase>("off");
  /** The screen for the first sentence is open. */
  const [isOpen, setIsOpen] = useState(false);
  const [words, setWords] = useState("");
  /** Why it ended, when that was not the user's choice. */
  const [problem, setProblem] = useState<Problem | null>(null);
  /** Something to know while it goes on. */
  const [note, setNote] = useState("");
  /** The user has started to speak, and the words are not there yet. */
  const [isHeard, setIsHeard] = useState(false);
  const [microphone, setMicrophone] = useState<MicrophoneInfo>();
  const [microphones, setMicrophones] = useState<MicrophoneInfo[]>([]);
  const [language, setLanguage] = useState<VoiceLanguage>("en-IN");
  const [sarvamWorks, setSarvamWorks] = useState(hasSarvam);
  const [canTalk, setCanTalk] = useState(false);
  const meter = useRef<HTMLDivElement>(null);
  const run = useRef<AbortController | null>(null);
  const engine = useRef<VoiceEngine | null>(null);
  const latest = useRef({ ask, language, sarvamWorks, microphone });
  useEffect(() => {
    latest.current = { ask, language, sarvamWorks, microphone };
  });
  useEffect(() => setCanTalk((sarvamWorks && canUseMicrophone()) || canRecognise()), [sarvamWorks]);

  const stop = useCallback(() => {
    run.current?.abort();
    run.current = null;
    setPhase("off");
    setWords("");
    setIsHeard(false);
  }, []);
  useEffect(() => () => run.current?.abort(), []);

  const close = useCallback(() => {
    stop();
    setIsOpen(false);
    setProblem(null);
    setNote("");
  }, [stop]);

  /** Runs one conversation, or one reply that is read aloud. A new one ends the one before. */
  const begin = useCallback(
    async (
      work: (engines: { sarvam: VoiceEngine | null; browser: VoiceEngine }, signal: AbortSignal) => Promise<void>,
    ) => {
      close();
      openAudio();
      const controller = new AbortController();
      run.current = controller;
      const { signal } = controller;
      const options = {
        signal,
        onLevel: (level: number) => meter.current?.style.setProperty("--level", level.toFixed(2)),
        onListening: (opened?: MicrophoneInfo) => {
          setPhase("listening");
          setWords("");
          setMicrophone(opened);
          if (opened) void listMicrophones().then(setMicrophones);
        },
        onMuted: () => setNote("No sound comes from this microphone. Is it muted?"),
        onSwitched: (from: MicrophoneInfo, to: MicrophoneInfo) => {
          setNote(
            `No sound came from ${shortName(from.name)}, so Genie listens with ${shortName(to.name)} now. Speak again.`,
          );
        },
        onSpeech: () => {
          setIsHeard(true);
          // The one that works is used the next time, too.
          if (latest.current.microphone) localStorage.setItem(MICROPHONE, latest.current.microphone.id);
        },
        onWords: (text: string) => {
          setWords(text);
          setNote("");
        },
        onSpoken: () => {
          setPhase("thinking");
          setIsHeard(false);
        },
      };
      const browser = browserVoice({ ...options, language: latest.current.language });
      const sarvam =
        latest.current.sarvamWorks && canUseMicrophone()
          ? sarvamVoice({ ...options, microphoneId: localStorage.getItem(MICROPHONE) ?? "" })
          : null;
      try {
        await work({ sarvam, browser }, signal);
      } catch (error) {
        if (!signal.aborted) setProblem(problemOf(error));
      }
      if (run.current === controller) stop(); // Also closes the microphone.
    },
    [close, stop],
  );

  /** Uses Sarvam. If it fails, the browser takes over, for the rest of the visit. */
  const either = useCallback(
    async <T>(
      { sarvam, browser }: { sarvam: VoiceEngine | null; browser: VoiceEngine },
      signal: AbortSignal,
      use: (engine: VoiceEngine) => Promise<T>,
      takesOver = "",
    ) => {
      if (sarvam && latest.current.sarvamWorks) {
        engine.current = sarvam;
        try {
          return await use(sarvam);
        } catch (error) {
          if (signal.aborted || isAboutMicrophone(error)) throw error;
          latest.current.sarvamWorks = false;
          setSarvamWorks(false);
          const reason = error instanceof ApiError ? error.message : "Genie's own voice doesn't work right now.";
          setNote(`${reason} So this is your browser's voice.${takesOver}`);
        }
      }
      engine.current = browser;
      return use(browser);
    },
    [],
  );

  const converse = useCallback(
    (said: string | undefined, onScreen: boolean) =>
      begin(async (engines, signal) => {
        setIsOpen(onScreen);
        for (let text = said; !signal.aborted; text = undefined) {
          if (!text) {
            setPhase("opening");
            text = await either(engines, signal, (engine) => engine.listen(), " Say it once more.");
          }
          if (!text) return setProblem(silence(latest.current.microphone?.name));
          setPhase("thinking");
          if (onScreen) {
            await new Promise((done) => setTimeout(done, READ_MS));
            if (signal.aborted) return;
            setIsOpen(false);
          }
          const reply = await latest.current.ask(text);
          if (!reply || signal.aborted) return; // The chat says what went wrong.
          setPhase("talking");
          setWords("");
          await either(engines, signal, (engine) => engine.speak(reply));
        }
      }),
    [begin, either],
  );

  /** Opens the screen and listens. */
  const open = useCallback(() => converse(undefined, true), [converse]);
  /** Goes on in the chat, where the food and the bill can be seen. With `said`, that is what the user said. */
  const talk = useCallback((said?: string) => converse(said, false), [converse]);
  /** Reads one reply aloud, without a conversation. */
  const read = useCallback(
    (text: string) => begin((engines, signal) => either(engines, signal, (engine) => engine.speak(text))),
    [begin, either],
  );

  const pickMicrophone = useCallback(
    (id: string) => {
      localStorage.setItem(MICROPHONE, id);
      void open();
    },
    [open],
  );

  return {
    phase,
    isOpen,
    words,
    problem,
    note: isHeard ? "I can hear you." : note,
    meter,
    canTalk,
    open,
    close,
    talk,
    read,
    stop,
    /** The sentence is complete: no need to wait for the pause. */
    finish: () => engine.current?.finish(),
    microphone,
    microphones,
    pickMicrophone,
    language,
    setLanguage: (language: VoiceLanguage) => {
      latest.current.language = language; // For a conversation that starts right now.
      setLanguage(language);
    },
    needsLanguage: !sarvamWorks,
  };
}
