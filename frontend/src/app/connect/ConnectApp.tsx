"use client";

import { Check, Copy } from "lucide-react";
import { useState, type ReactNode } from "react";
import { api, errorText } from "@/lib/api";

export function ConnectApp({ url }: { url: string }) {
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const shown = token || "YOUR_TOKEN";

  async function create() {
    try {
      setToken((await api<{ token: string }>("/auth/mcp-token", { method: "POST" })).token);
    } catch (cause) {
      setError(errorText(cause));
    }
  }

  return (
    <ol className="min-w-0 space-y-9">
      <Step number={1} title="Get your access token">
        <p className="text-muted">
          Anyone with this token can order as you, so treat it like a password. It is shown once.
        </p>
        {token ? (
          <Snippet label="Access token" text={token} />
        ) : (
          <button className="btn btn-main mt-3" onClick={create}>
            Create access token
          </button>
        )}
        {error && (
          <p role="alert" className="mt-2 text-bad">
            {error}
          </p>
        )}
      </Step>
      <Step number={2} title="Add Twiggy to your app">
        <h3 className="mt-3">Claude Code</h3>
        <p className="text-muted">Run this in a terminal.</p>
        <Snippet
          label="Claude Code command"
          text={`claude mcp add --transport http twiggy ${url} --header "Authorization: Bearer ${shown}"`}
        />
        <h3 className="mt-6">Cursor</h3>
        <p className="text-muted">
          Put this in <code className="font-semibold text-ink">.cursor/mcp.json</code>.
        </p>
        <Snippet
          label="Cursor settings"
          text={JSON.stringify(
            { mcpServers: { twiggy: { url, headers: { Authorization: `Bearer ${shown}` } } } },
            null,
            2,
          )}
        />
      </Step>
      <Step number={3} title="Ask for food">
        <p className="text-muted">For example: “Find me a spicy dinner under ₹300 on Twiggy.”</p>
      </Step>
    </ol>
  );
}

function Step({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  return (
    <li className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4">
      <span aria-hidden className="flex size-10 items-center justify-center rounded-full bg-haldi text-lg font-bold">
        {number}
      </span>
      <div>
        <h2 className="display pt-1.5 pb-1 text-[1.75rem]">{title}</h2>
        {children}
      </div>
    </li>
  );
}

function Snippet({ label, text }: { label: string; text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="mt-3 flex items-start gap-3 rounded-2xl bg-black p-2 pl-4 text-white">
      <pre
        aria-label={label}
        role="region"
        tabIndex={0}
        className="min-w-0 flex-1 overflow-x-auto py-2.5 text-[0.8125rem] leading-relaxed focus-visible:shadow-none focus-visible:outline-haldi"
      >
        {text}
      </pre>
      <button
        className="btn min-h-10 shrink-0 bg-white/12 px-4 text-sm hover:bg-white/25 focus-visible:shadow-none focus-visible:outline-haldi"
        onClick={async () => {
          await navigator.clipboard.writeText(text);
          setCopied(true);
        }}
      >
        {copied ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />} {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}
