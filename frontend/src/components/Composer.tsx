"use client";

import { ArrowUp, LoaderCircle, Mic, Volume2, VolumeX } from "lucide-react";
import { useEffect, type RefObject } from "react";
import type { useVoice, VoiceLanguage } from "@/lib/useVoice";

export function Composer({
  inputRef,
  value,
  onValue,
  onSend,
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
      className="w-full"
    >
      {voice.problem && (
        <p role="alert" className="mb-2 text-bad">
          {voice.problem}
        </p>
      )}
      <div className="flex items-end gap-1.5 rounded-[1.75rem] border-2 border-black bg-white p-1.5 focus-within:ring-4 focus-within:ring-haldi">
        <textarea
          ref={inputRef}
          rows={1}
          maxLength={1000}
          aria-label="Message Genie"
          placeholder={voice.listening ? "Listening" : "Kuch teekha dikhao"}
          value={voice.listening ? voice.heard : value}
          readOnly={voice.listening}
          onChange={(event) => onValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              onSend();
            }
          }}
          className="max-h-36 min-h-11 min-w-0 flex-1 resize-none bg-transparent px-3.5 py-2.5 text-[1.0625rem] leading-6 placeholder:text-muted focus-visible:shadow-none focus-visible:outline-none"
        />
        {voice.canListen && (
          <button
            type="button"
            aria-label={voice.listening ? "Stop listening" : "Talk to Genie"}
            aria-pressed={voice.listening}
            disabled={busy}
            onClick={() => (voice.listening ? voice.stop() : voice.listen(language))}
            className={`flex size-11 shrink-0 items-center justify-center rounded-full ${voice.listening ? "animate-listening bg-bad text-white" : "hover:bg-page"}`}
          >
            <Mic size={20} aria-hidden />
          </button>
        )}
        <button aria-label="Send" disabled={busy || !value.trim()} className="btn btn-main size-11 shrink-0 p-0">
          {busy ? (
            <LoaderCircle size={20} aria-hidden className="animate-spin" />
          ) : (
            <ArrowUp size={22} strokeWidth={2.5} aria-hidden />
          )}
        </button>
      </div>
      <div className="mt-2 flex min-h-8 items-center justify-between gap-3 px-2 text-sm text-muted">
        <span>Genie orders only after your yes.</span>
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
              className="rounded-md p-1.5 hover:bg-page aria-pressed:bg-haldi aria-pressed:text-ink"
            >
              {speaking ? <Volume2 size={18} aria-hidden /> : <VolumeX size={18} aria-hidden />}
            </button>
          </span>
        )}
      </div>
    </form>
  );
}
