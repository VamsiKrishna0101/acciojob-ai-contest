"use client";

import { ArrowUp, LoaderCircle, Mic, Volume2, VolumeX } from "lucide-react";
import { useEffect, type RefObject } from "react";
import type { VoiceLanguage } from "@/lib/voice/browserVoice";
import type { Voice } from "@/lib/voice/useVoice";

export function Composer({
  inputRef,
  talkRef,
  value,
  onValue,
  onSend,
  busy,
  voice,
  readsAloud,
  onReadsAloud,
}: {
  inputRef: RefObject<HTMLTextAreaElement | null>;
  talkRef: RefObject<HTMLButtonElement | null>;
  value: string;
  onValue: (value: string) => void;
  onSend: () => void;
  busy: boolean;
  voice: Voice;
  /** Answers to typed messages are spoken too. */
  readsAloud: boolean;
  onReadsAloud: (on: boolean) => void;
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
      {voice.phase === "off" && (voice.problem || voice.note) && (
        <p role="alert" className="mb-2 px-2">
          {voice.problem ? `${voice.problem.title.join(" ")}. Tap Talk to go on.` : voice.note}
        </p>
      )}
      <div className="flex items-end gap-1.5 rounded-[1.75rem] border-2 border-black bg-white p-1.5 focus-within:ring-4 focus-within:ring-haldi">
        <textarea
          ref={inputRef}
          rows={1}
          maxLength={1000}
          aria-label="Message Genie"
          placeholder="Kuch teekha dikhao"
          value={value}
          onChange={(event) => onValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              onSend();
            }
          }}
          className="max-h-36 min-h-11 min-w-0 flex-1 resize-none bg-transparent px-3.5 py-2.5 text-[1.0625rem] leading-6 placeholder:text-muted focus-visible:shadow-none focus-visible:outline-none"
        />
        {/* Nothing typed yet: talk. The arrow takes its place with the first letter. */}
        {voice.canTalk && !value.trim() && !busy ? (
          <button
            ref={talkRef}
            type="button"
            aria-label="Talk to Genie"
            onClick={voice.open}
            className="btn shrink-0 bg-haldi px-4.5 hover:bg-black hover:text-white"
          >
            <Mic size={20} aria-hidden /> Talk
          </button>
        ) : (
          <button aria-label="Send" disabled={busy || !value.trim()} className="btn btn-main size-11 shrink-0 p-0">
            {busy ? (
              <LoaderCircle size={20} aria-hidden className="animate-spin" />
            ) : (
              <ArrowUp size={22} strokeWidth={2.5} aria-hidden />
            )}
          </button>
        )}
      </div>
      <div className="mt-2 flex min-h-8 items-center justify-between gap-3 px-2 text-sm text-muted max-lg:hidden">
        <span>Genie orders only after your yes.</span>
        {voice.canTalk && (
          <span className="flex shrink-0 items-center gap-1">
            {voice.needsLanguage && (
              <select
                aria-label="Voice language"
                value={voice.language}
                onChange={(event) => voice.setLanguage(event.target.value as VoiceLanguage)}
                className="rounded bg-transparent py-1"
              >
                <option value="en-IN">English</option>
                <option value="hi-IN">हिन्दी</option>
              </select>
            )}
            <ReadAloud on={readsAloud} onChange={onReadsAloud} className="p-1.5" />
          </span>
        )}
      </div>
    </form>
  );
}

export function ReadAloud({
  on,
  onChange,
  className,
}: {
  on: boolean;
  onChange: (on: boolean) => void;
  className: string;
}) {
  const Icon = on ? Volume2 : VolumeX;
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label="Read replies aloud"
      title="Read replies aloud"
      onClick={() => onChange(!on)}
      className={`flex items-center justify-center rounded-md hover:bg-page aria-pressed:bg-haldi aria-pressed:text-ink ${className}`}
    >
      <Icon size={18} aria-hidden />
    </button>
  );
}
