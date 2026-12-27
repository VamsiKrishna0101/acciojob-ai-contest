"use client";

import { Mic, X } from "lucide-react";
import { useEffect, useRef } from "react";
import type { Phase, Voice } from "@/lib/voice/useVoice";

const TITLES: Record<Exclude<Phase, "off">, string> = {
  opening: "Starting",
  listening: "Listening",
  thinking: "Thinking",
  talking: "Talking",
};
/** How tall each bar gets. Uneven, like a voice. */
const BARS = [0.45, 0.8, 0.6, 1, 0.7, 0.9, 0.5];

/** Takes the place of the text field while a conversation goes on, so the food and the bill stay in view. Yellow is the user's turn, black is Genie's. */
export function VoiceBar({ voice, hint }: { voice: Voice; hint: string }) {
  const { phase, words, note, meter, talk, stop } = voice;
  const stopButton = useRef<HTMLButtonElement>(null);
  useEffect(() => stopButton.current?.focus(), []);
  if (phase === "off") return null;
  const isUsersTurn = phase === "opening" || phase === "listening";

  return (
    <section
      aria-label="Voice"
      className={`rounded-[1.75rem] p-4 pl-5 transition-colors duration-200 ${isUsersTurn ? "bg-haldi" : "bg-black text-white"}`}
    >
      <div className="flex items-center justify-between gap-4">
        <p role="status" className="display pt-1.5 text-[3.25rem]">
          {TITLES[phase]}
        </p>
        <div ref={meter} aria-hidden className="flex h-13 items-center gap-1.25">
          {BARS.map((height, index) => (
            <span
              key={index}
              className={`w-1.75 rounded-full transition-[height] duration-100 ${isUsersTurn ? "bg-black" : "bg-haldi"} ${phase === "thinking" ? "animate-wave" : ""}`}
              style={{
                height: `calc(0.4375rem + var(--level, 0) * ${height} * 2.75rem)`,
                animationDelay: `${index * 90}ms`,
              }}
            />
          ))}
        </div>
      </div>
      <div className="mt-2 flex min-h-11 items-center justify-between gap-3">
        <p className="leading-snug">{words || note || (isUsersTurn && hint)}</p>
        <div className="flex shrink-0 gap-2">
          {phase === "talking" && (
            <button type="button" onClick={() => talk()} className="btn btn-bright px-4.5">
              <Mic size={18} aria-hidden /> Answer
            </button>
          )}
          <button
            ref={stopButton}
            type="button"
            onClick={stop}
            className={`btn px-4.5 ${isUsersTurn ? "btn-main" : "bg-white/15 hover:bg-white/30"}`}
          >
            <X size={18} aria-hidden /> Stop
          </button>
        </div>
      </div>
    </section>
  );
}
