import type { Metadata } from "next";
import { AppFrame } from "@/components/AppFrame";
import { BACKEND_URL } from "@/lib/session";
import { ConnectApp } from "./ConnectApp";

export const metadata: Metadata = { title: "Connect apps | Genie by Twiggy" };

const TOOLS = [
  ["search_restaurants", "Find dishes by craving, price, spice, time and rating"],
  ["get_menu", "Read a menu, with what suits you"],
  ["add_to_cart", "Add, change or remove a dish"],
  ["view_cart", "See the cart and its total"],
  ["preview_order", "Show the bill before ordering"],
  ["place_order", "Order, only after your yes"],
  ["track_order", "Follow an order"],
  ["cancel_order", "Cancel before the kitchen starts"],
];

export default function ConnectPage() {
  return (
    <AppFrame>
      <main className="mx-auto w-full max-w-5xl px-4 py-7 sm:px-8">
        <h1 className="display text-[2.25rem] sm:text-[2.75rem]">Order from Claude or Cursor</h1>
        <p className="mt-1.5 max-w-2xl text-muted">
          Twiggy is also an MCP server. An AI app you connect follows the same diet, allergy and confirmation rules, and
          what it does shows up in your cart here as it happens.
        </p>
        <div className="mt-8 grid gap-10 xl:grid-cols-[1fr_20rem]">
          <ConnectApp url={`${BACKEND_URL}/mcp`} />
          <section>
            <h2 className="text-base">What the app can do</h2>
            <dl className="mt-3 divide-y divide-line border-y border-line">
              {TOOLS.map(([name, use]) => (
                <div key={name} className="py-2.5">
                  <dt>
                    <code className="text-[0.8125rem] font-semibold">{name}</code>
                  </dt>
                  <dd className="text-[0.8125rem] text-muted">{use}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </main>
    </AppFrame>
  );
}
