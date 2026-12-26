"use client";

import { Mic, SendHorizontal, Square, Volume2, VolumeX } from "lucide-react";
import { useEffect, type RefObject } from "react";
import type { useVoice, VoiceLanguage } from "@/lib/useVoice";

export function Composer({
  inputRef,
  value,
  onValue,
  onSend,
  onStop,
  busy,
  voice,
  language,
  onLanguage,
  speaking,
  onSpeaking,
}: {
  inputRef: RefObject<HTMLTextAreaElement | null>;
  value: string;
  onValue: (value: string) => void;
  onSend: () => void;
  onStop: () => void;
  busy: boolean;
  voice: ReturnType<typeof useVoice>;
  language: VoiceLanguage;
  onLanguage: (language: VoiceLanguage) => void;
  speaking: boolean;
  onSpeaking: (on: boolean) => void;
}) {
  // Grow with the text, up to the CSS maximum.
  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.style.height = "auto";
    input.style.height = `${input.scrollHeight}px`;
  }, [value, inputRef]);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSend();
      }}
      className="mx-auto w-full max-w-3xl px-4 pb-3 sm:px-6"
    >
      {voice.problem && (
        <p role="alert" className="mb-2 text-[0.95rem] text-mirchi">
          {voice.problem}
        </p>
      )}
      <div className="flex items-end gap-1 rounded-xl border-2 border-kokum bg-white p-1.5 focus-within:border-leaf focus-within:ring-3 focus-within:ring-haldi">
        <textarea
          ref={inputRef}
          rows={1}
          maxLength={1000}
          aria-label="Message Genie"
          placeholder={voice.listening ? "Listening" : "What do you feel like eating?"}
          value={voice.listening ? voice.heard : value}
          readOnly={voice.listening}
          onChange={(event) => onValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              onSend();
            }
          }}
          className="max-h-36 min-h-11 flex-1 resize-none bg-transparent px-2.5 pt-2.5 pb-1.5 focus-visible:shadow-none focus-visible:outline-none"
        />
        {voice.canListen && (
          <button
            type="button"
            aria-label={voice.listening ? "Stop listening" : "Talk to Genie"}
            aria-pressed={voice.listening}
            disabled={busy}
            onClick={() => (voice.listening ? voice.stop() : voice.listen(language))}
            className={`flex size-11 items-center justify-center rounded-lg ${voice.listening ? "animate-listening bg-mirchi text-white" : "hover:bg-steel"}`}
          >
            <Mic size={20} aria-hidden />
          </button>
        )}
        {busy ? (
          <button type="button" aria-label="Stop" onClick={onStop} className="btn btn-main size-11 p-0">
            <Square size={18} aria-hidden />
          </button>
        ) : (
          <button aria-label="Send" disabled={!value.trim()} className="btn btn-main size-11 p-0">
            <SendHorizontal size={20} aria-hidden />
          </button>
        )}
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-3 text-sm text-kokum-soft">
        <span>Genie always shows the bill and waits for your yes.</span>
        {voice.canListen && (
          <span className="flex shrink-0 items-center gap-1">
            <select
              aria-label="Voice language"
              value={language}
              onChange={(event) => onLanguage(event.target.value as VoiceLanguage)}
              className="rounded bg-transparent py-1"
            >
              <option value="en-IN">English</option>
              <option value="hi-IN">हिन्दी</option>
            </select>
            <button
              type="button"
              aria-pressed={speaking}
              aria-label="Read replies aloud"
              title="Read replies aloud"
              onClick={() => onSpeaking(!speaking)}
              className="rounded p-1.5 hover:bg-white aria-pressed:text-leaf"
            >
              {speaking ? <Volume2 size={18} aria-hidden /> : <VolumeX size={18} aria-hidden />}
            </button>
          </span>
        )}
      </div>
    </form>
  );
}
