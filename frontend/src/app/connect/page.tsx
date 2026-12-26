import { AppFrame } from "@/components/AppFrame";
import { BACKEND_URL } from "@/lib/session";
import { ConnectApp } from "./ConnectApp";

export default function ConnectPage() {
  return (
    <AppFrame>
      <main className="mx-auto w-full max-w-2xl px-5 py-10">
        <h1 className="text-5xl">Order from Claude or Cursor</h1>
        <p className="mt-2 max-w-xl">
          Twiggy is also an MCP server. Connect it to an AI app you already use, and orders follow the same diet,
          allergy and confirmation rules. Changes show up on your ticket here as they happen.
        </p>
        <ConnectApp url={`${BACKEND_URL}/mcp`} />
      </main>
    </AppFrame>
  );
}
