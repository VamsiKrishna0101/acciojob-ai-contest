"use client";

import { Check, Copy } from "lucide-react";
import { useState, type ReactNode } from "react";
import { APPS, type AppName } from "./apps";

/** Choose an app, get its settings with the token already inside, and see it connect. */
export function AppSetup({
  url,
  setup,
  isDone,
  onConnect,
  onAgain,
}: {
  url: string;
  setup?: { app: AppName; token: string };
  isDone: boolean;
  onConnect: (app: AppName) => void;
  onAgain: () => void;
}) {
  const [chosen, setChosen] = useState<AppName>("claude-code");
  const { name, where, settings, then } = APPS[chosen];
  const token = setup?.app === chosen ? setup.token : undefined;

  return (
    <section className="mt-10">
      <h2 className="display text-[2.5rem] lg:text-[4rem]">Add an app</h2>
      <div role="group" aria-label="Choose your app" className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {(Object.keys(APPS) as AppName[]).map((app) => {
          const { name, Icon } = APPS[app];
          return (
            <button
              key={app}
              aria-pressed={app === chosen}
              onClick={() => setChosen(app)}
              className="flex min-h-28 flex-col items-start justify-between rounded-3xl bg-page p-4 text-left transition-colors hover:bg-line aria-pressed:bg-black aria-pressed:text-white lg:min-h-36 lg:p-5"
            >
              <Icon size={28} aria-hidden />
              <span className="display text-[1.625rem] lg:text-[2.25rem]">{name}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 rounded-3xl bg-page p-5 lg:p-8">
        {!token ? (
          <div className="flex flex-col items-start gap-5 lg:flex-row lg:items-center lg:justify-between">
            <p className="max-w-2xl text-lg leading-snug">
              You get {settings ? "one text to copy, with your own token already in it" : "an address and a token"}.
              Only this app uses the token, so you can disconnect it at any time.
            </p>
            <button className="btn btn-main min-h-13 shrink-0 px-8 text-lg" onClick={() => onConnect(chosen)}>
              Connect {name === "Other app" ? "another app" : name}
            </button>
          </div>
        ) : (
          <>
            <ol className="space-y-7">
              <Step number={1} title={where}>
                {settings ? (
                  <Snippet label={`Settings for ${name}`} text={settings(url, token)} />
                ) : (
                  <>
                    <Snippet label="Address" text={url} />
                    <Snippet label="Access token" text={token} />
                  </>
                )}
                <p className="mt-2 text-muted">Whoever has the token can order as you. It is shown only this once.</p>
              </Step>
              <Step number={2} title={then}>
                <p>Then ask, for example: “Find me a spicy dinner under ₹300 on Twiggy.”</p>
              </Step>
            </ol>
            <div
              role="status"
              className={`mt-7 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl p-4 font-semibold transition-colors duration-500 ${isDone ? "bg-pudina" : "bg-white"}`}
            >
              {isDone ? (
                <Check size={24} strokeWidth={3} aria-hidden />
              ) : (
                <span aria-hidden className="m-1.5 size-3 animate-pulse rounded-full bg-mirchi" />
              )}
              <span className="flex-1">{isDone ? `${name} is connected` : `Waiting for ${name}`}</span>
              {isDone && (
                <button className="btn btn-main" onClick={onAgain}>
                  Done
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

function Step({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  return (
    <li className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4">
      <span aria-hidden className="flex size-10 items-center justify-center rounded-full bg-haldi text-lg font-bold">
        {number}
      </span>
      <div>
        <h3 className="pt-1.5 text-xl">{title}</h3>
        <div className="mt-1">{children}</div>
      </div>
    </li>
  );
}

function Snippet({ label, text }: { label: string; text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="mt-3 flex flex-col gap-2 rounded-2xl bg-black p-2 text-white sm:flex-row sm:items-start sm:gap-3 sm:pl-4">
      <pre
        aria-label={label}
        role="region"
        tabIndex={0}
        className="min-w-0 flex-1 overflow-x-auto p-2.5 text-[0.875rem] leading-relaxed focus-visible:shadow-none focus-visible:outline-haldi sm:px-0"
      >
        {text}
      </pre>
      <button
        className="btn btn-bright shrink-0 focus-visible:outline-white"
        onClick={async () => {
          await navigator.clipboard.writeText(text);
          setCopied(true);
        }}
      >
        {copied ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />} {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}
