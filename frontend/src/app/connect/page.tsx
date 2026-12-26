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
      <main className="mx-auto w-full max-w-6xl px-4 pt-3 pb-10 lg:px-10 lg:pt-5">
        <h1 className="display text-[3.25rem] sm:text-[clamp(3.75rem,6.6vw,7rem)]">Order from Claude or Cursor</h1>
        <p className="mt-3 max-w-2xl lg:text-lg">
          Twiggy is also an MCP server. An AI app you connect follows the same diet, allergy and confirmation rules, and
          what it does shows up in your cart here as it happens.
        </p>
        <div className="mt-8 grid gap-10 xl:grid-cols-[1fr_20rem]">
          <ConnectApp url={`${BACKEND_URL}/mcp`} />
          <section>
            <h2 className="display text-[1.75rem]">What the app can do</h2>
            <dl className="mt-3 divide-y divide-line border-t-2 border-black">
              {TOOLS.map(([name, use]) => (
                <div key={name} className="py-2.5">
                  <dt>
                    <code className="text-[0.9375rem] font-semibold">{name}</code>
                  </dt>
                  <dd className="text-[0.9375rem] text-muted">{use}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </main>
    </AppFrame>
  );
}
