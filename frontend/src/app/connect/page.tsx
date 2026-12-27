import type { Metadata } from "next";
import { AppFrame } from "@/components/AppFrame";
import { BACKEND_URL } from "@/lib/session";
import { ConnectedApps } from "./ConnectedApps";

export const metadata: Metadata = { title: "Connect apps | Genie by Twiggy" };

const TOOLS = [
  ["search_restaurants", "Finds dishes by craving, price, spice, time and rating"],
  ["get_menu", "Reads a menu, with what suits you"],
  ["add_to_cart", "Adds, changes or removes a dish"],
  ["view_cart", "Sees the cart and its total"],
  ["preview_order", "Shows the bill before ordering"],
  ["place_order", "Orders, only after your yes"],
  ["track_order", "Follows an order to your door"],
  ["cancel_order", "Cancels before the kitchen starts"],
];

export default function ConnectPage() {
  return (
    <AppFrame>
      <main className="mx-auto w-full max-w-[88rem] px-4 pt-1 pb-10 lg:px-10">
        <ConnectedApps url={`${BACKEND_URL}/mcp`} />
        <section className="mt-12 rounded-3xl bg-black p-5 text-white lg:p-10">
          <h2 className="display text-[2.5rem] lg:text-[4rem]">What an app can do</h2>
          <p className="mt-2 max-w-2xl lg:text-lg">
            These 8 tools and nothing else. Your diet, allergies and spending limits are checked by Twiggy, so no app
            can skip them.
          </p>
          <dl className="mt-7 grid gap-x-8 gap-y-6 sm:grid-cols-2 xl:grid-cols-4">
            {TOOLS.map(([name, use]) => (
              <div key={name} className="border-t-2 border-white/30 pt-3">
                <dt>
                  <code className="font-semibold text-haldi">{name}</code>
                </dt>
                <dd className="mt-1 leading-snug">{use}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>
    </AppFrame>
  );
}
