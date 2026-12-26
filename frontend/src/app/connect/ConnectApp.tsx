"use client";

import { useState } from "react";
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
    <div className="mt-8 space-y-8">
      <section>
        <h2 className="text-3xl">Get your access token</h2>
        <p className="mt-1">Anyone with this token can order as you, so treat it like a password. It is shown once.</p>
        {token ? (
          <Snippet label="Access token" text={token} />
        ) : (
          <button className="btn btn-main mt-3" onClick={create}>
            Create access token
          </button>
        )}
        {error && (
          <p role="alert" className="mt-2 text-mirchi">
            {error}
          </p>
        )}
      </section>
      <section>
        <h2 className="text-3xl">Claude Code</h2>
        <p className="mt-1">Run this in a terminal.</p>
        <Snippet
          label="Claude Code command"
          text={`claude mcp add --transport http twiggy ${url} --header "Authorization: Bearer ${shown}"`}
        />
      </section>
      <section>
        <h2 className="text-3xl">Cursor</h2>
        <p className="mt-1">
          Put this in <strong>.cursor/mcp.json</strong>.
        </p>
        <Snippet
          label="Cursor settings"
          text={JSON.stringify({ mcpServers: { twiggy: { url, headers: { Authorization: `Bearer ${shown}` } } } }, null, 2)}
        />
      </section>
      <p>Then ask: “Find me a spicy dinner under ₹300 on Twiggy.”</p>
    </div>
  );
}

function Snippet({ label, text }: { label: string; text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="mt-3 rounded-lg bg-kokum p-4 text-white">
      <pre aria-label={label} role="region" tabIndex={0} className="overflow-x-auto text-sm leading-relaxed">
        {text}
      </pre>
      <button
        className="btn btn-main mt-3"
        onClick={async () => {
          await navigator.clipboard.writeText(text);
          setCopied(true);
        }}
      >
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}
