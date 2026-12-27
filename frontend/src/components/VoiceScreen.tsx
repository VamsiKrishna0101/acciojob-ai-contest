"use client";

import { Keyboard, Mic, X } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { VoiceLanguage } from "@/lib/voice/browserVoice";
import type { Problem } from "@/lib/voice/problems";
import type { Phase, Voice } from "@/lib/voice/useVoice";

/** How far each letter stretches with the voice. Uneven, like a voice. */
const STRETCH = [0.16, 0.36, 0.26, 0.48, 0.3, 0.44, 0.2, 0.4, 0.28];

const TITLES: Record<Phase, Problem["title"]> = {
  off: ["One", "second"],
  opening: ["One", "second"],
  listening: ["Genie is", "listening"],
  thinking: ["Got", "it"],
  talking: ["Got", "it"],
};
const ASKING: Problem = {
  title: ["Allow", "the mic"],
  text: "Your browser asks for it, next to the address of this page.",
};

/** The whole screen listens: it shows the words while they are spoken, and closes when Genie has them. */
export function VoiceScreen({ voice, hint, onType }: { voice: Voice; hint: string; onType: () => void }) {
  const { phase, words, problem, note, meter, open, close, finish } = voice;
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);
  const sentence = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    sentence.current?.scrollTo(0, sentence.current.scrollHeight); // The newest words stay in view.
  }, [words]);
  const isAsking = useIsAsking(phase === "opening");

  const state = problem ?? (isAsking ? ASKING : { title: TITLES[phase], text: note || hint });
  const [first, second] = state.title;
  const isQuote = Boolean(words) && !problem;
  const isLong = isQuote && words.length > 80;
  const colours = problem ? "bg-mirchi" : phase === "thinking" ? "bg-black text-white" : "bg-haldi";

  return (
    <dialog
      ref={dialog}
      aria-label="Talk to Genie"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      className={`@container-size fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none transition-colors duration-200 ${colours}`}
    >
      <div className="flex h-full flex-col p-5 lg:p-10">
        <button
          type="button"
          aria-label="Close"
          onClick={close}
          className="absolute top-4 right-4 z-10 flex size-14 items-center justify-center rounded-full bg-black text-white hover:bg-white hover:text-black lg:top-8 lg:right-8"
        >
          <X size={28} strokeWidth={2.5} aria-hidden />
        </button>

        {/* Two lines on a phone, one on a laptop: always as wide as the screen. */}
        <div
          ref={meter}
          className="display pt-14 text-[min(27cqw,19cqh)] landscape:pt-1 landscape:text-[min(14cqw,36cqh)]"
        >
          <p role="status" className="sr-only">
            {first} {second}
          </p>
          <div aria-hidden className="mb-[0.45em] gap-[0.2em] whitespace-nowrap landscape:flex">
            <div>{first}</div>
            <div>
              {[...second].map((letter, index) => (
                <span
                  key={index}
                  className="letter whitespace-pre"
                  style={{ "--stretch": STRETCH[index % STRETCH.length] } as CSSProperties}
                >
                  {letter}
                </span>
              ))}
            </div>
          </div>
        </div>

        <p
          ref={sentence}
          role={problem ? "alert" : undefined}
          className={`min-h-0 max-w-[32ch] flex-1 overflow-y-auto leading-[1.1] font-bold ${isLong ? "text-[1.625rem] lg:text-[2.5rem]" : "text-[2.125rem] lg:text-[3.5rem]"} ${isQuote || problem ? "" : "opacity-70"}`}
        >
          {isQuote ? `“${words}”` : state.text}
        </p>

        <div className="flex flex-wrap items-center gap-2.5 pt-5">
          {problem && (
            <button type="button" onClick={open} className="btn btn-main min-h-14 px-5 sm:px-7 sm:text-lg">
              <Mic size={20} aria-hidden /> Try again
            </button>
          )}
          {phase !== "thinking" && (
            <button
              type="button"
              onClick={onType}
              className="btn min-h-14 bg-white px-5 sm:px-6 sm:text-lg hover:bg-page"
            >
              <Keyboard size={20} aria-hidden /> Type instead
            </button>
          )}
          {/* It comes after the other button, so nothing moves under a finger. */}
          {phase === "listening" && words && (
            <button type="button" onClick={finish} className="btn btn-main min-h-14 px-5 sm:px-7 sm:text-lg">
              Ask Genie
            </button>
          )}
          <Settings voice={voice} />
        </div>
      </div>
    </dialog>
  );
}

/** Which microphone, and for the browser's voice also which language. */
function Settings({ voice }: { voice: Voice }) {
  const { phase, open, microphone, microphones, pickMicrophone, needsLanguage, language, setLanguage } = voice;
  if (phase === "thinking") return null;
  return (
    <div className="flex min-w-0 items-center gap-2 max-sm:w-full sm:ml-auto">
      {needsLanguage && (
        <select
          aria-label="Voice language"
          value={language}
          onChange={(event) => {
            setLanguage(event.target.value as VoiceLanguage);
            void open();
          }}
          className="min-h-11 rounded-full bg-transparent px-2 font-semibold"
        >
          <option value="en-IN">English</option>
          <option value="hi-IN">हिन्दी</option>
        </select>
      )}
      {microphones.length > 0 && (
        <label className="flex min-w-0 items-center gap-1.5">
          <Mic size={18} aria-hidden className="shrink-0" />
          <select
            aria-label="Microphone"
            value={microphone?.id}
            onChange={(event) => pickMicrophone(event.target.value)}
            className="min-h-11 min-w-0 rounded-full bg-transparent px-1 font-semibold sm:max-w-80"
          >
            {microphones.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}

/** True while the browser asks the user for the microphone. */
function useIsAsking(isOpening: boolean): boolean {
  const [isAsking, setIsAsking] = useState(false);
  useEffect(() => {
    if (!isOpening) return;
    let isOver = false;
    void navigator.permissions
      ?.query({ name: "microphone" as PermissionName })
      .then(({ state }) => !isOver && setIsAsking(state === "prompt"))
      .catch(() => {}); // Not every browser tells.
    return () => {
      isOver = true;
      setIsAsking(false);
    };
  }, [isOpening]);
  return isAsking;
}
