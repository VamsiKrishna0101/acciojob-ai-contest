"use client";

import { useCallback, useState } from "react";
import { DishCutout } from "@/components/DishPhoto";
import { api, errorText } from "@/lib/api";
import { useLive } from "@/lib/useLive";
import { AppSetup } from "./AppSetup";
import { APPS, type AppName, type ConnectedApp } from "./apps";

/** The page changes by itself: the backend sends an event as soon as an app says hello. */
export function ConnectedApps({ url }: { url: string }) {
  const [apps, setApps] = useState<ConnectedApp[]>([]);
  const [setup, setSetup] = useState<{ app: AppName; token: string }>();
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setApps((await api<{ apps: ConnectedApp[] }>("/auth/apps")).apps);
    } catch (cause) {
      setError(errorText(cause));
    }
  }, []);
  useLive("/api/events", (event) => event.type === "app" && void load(), load);

  /** Runs a change, then shows what the backend has now. */
  async function change(action: () => Promise<void>) {
    setError("");
    try {
      await action();
    } catch (cause) {
      setError(errorText(cause));
    }
    await load();
  }

  const inUse = apps.filter((app) => app.lastUsedAt);
  // The newest token of an app comes first, and that is the one being set up.
  const isDone = Boolean(setup && apps.find((app) => app.app === setup.app)?.lastUsedAt);

  return (
    <>
      <Hero connected={isDone ? APPS[setup!.app].name : undefined} />
      {error && (
        <p role="alert" className="mt-5 font-semibold text-bad">
          {error}
        </p>
      )}
      {inUse.length > 0 && (
        <section className="mt-10">
          <h2 className="display text-[2.5rem] lg:text-[4rem]">Your apps</h2>
          <ul aria-label="Your apps" className="mt-4 border-t-2 border-black">
            {inUse.map((app) => (
              <AppRow
                key={app.id}
                app={app}
                onDisconnect={() =>
                  change(async () => {
                    await api(`/auth/apps/${app.id}`, { method: "DELETE" });
                    if (setup?.app === app.app) setSetup(undefined);
                  })
                }
              />
            ))}
          </ul>
        </section>
      )}
      <AppSetup
        url={url}
        setup={setup}
        isDone={isDone}
        onConnect={(app) =>
          change(async () => {
            const { token } = await api<{ token: string }>("/auth/mcp-token", { method: "POST", body: { app } });
            setSetup({ app, token });
          })
        }
        onAgain={() => setSetup(undefined)}
      />
    </>
  );
}

/** What it looks like in a terminal. When an app connects, the block turns green and says so. */
function Hero({ connected }: { connected?: string }) {
  return (
    <header
      className={`relative grid gap-6 overflow-hidden rounded-3xl p-5 transition-colors duration-500 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-10 lg:p-10 ${connected ? "bg-pudina" : "bg-haldi"}`}
    >
      <div>
        <h1 aria-live="polite" className="display text-[min(17vw,4.5rem)] lg:text-[clamp(4.5rem,7.4vw,8rem)]">
          {connected ? `${connected} is connected` : "Order from Claude or Cursor"}
        </h1>
        <p className="mt-4 max-w-xl text-lg leading-snug font-medium lg:text-xl">
          {connected
            ? "Ask it for food. Whatever it does shows up in your cart here."
            : "Connect Twiggy to your AI app and ask for dinner where you already work. It knows your diet and waits for your yes."}
        </p>
      </div>
      <div aria-hidden className="relative pb-28 lg:pb-20">
        <div className="rounded-2xl bg-black p-5 font-mono text-[0.8125rem] leading-relaxed text-white sm:text-[0.9375rem] lg:p-6">
          <p>
            <span className="text-haldi">&gt;</span> spicy dinner under ₹300 on twiggy
          </p>
          <p className="mt-3 text-white/70">twiggy: search_restaurants</p>
          <p className="text-white/70">twiggy: add_to_cart</p>
          <p className="text-white/70">twiggy: preview_order</p>
          <p className="mt-3 max-w-[26ch]">Mysore Masala Dosa, ₹272, here in 19 minutes. Shall I order it?</p>
          <p className="mt-3">
            <span className="text-haldi">&gt;</span> yes
          </p>
        </div>
        <DishCutout
          name="Mysore Masala Dosa"
          sizes="(min-width: 1024px) 380px, 240px"
          className="absolute! -right-4 -bottom-3 h-44 w-48 animate-serve drop-shadow-[0_1.25rem_1rem_rgb(0_0_0/0.35)] sm:h-60 sm:w-72 lg:-right-6 lg:-bottom-10 lg:h-72 lg:w-80"
        />
      </div>
    </header>
  );
}

const AGO = new Intl.RelativeTimeFormat("en-IN", { numeric: "auto" });
function ago(iso: string) {
  const minutes = Math.round((Date.now() - Date.parse(iso)) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return AGO.format(-minutes, "minute");
  return minutes < 24 * 60
    ? AGO.format(-Math.round(minutes / 60), "hour")
    : AGO.format(-Math.round(minutes / 1440), "day");
}
const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "long" });

function AppRow({ app, onDisconnect }: { app: ConnectedApp; onDisconnect: () => void }) {
  const [asking, setAsking] = useState(false);
  const { name, Icon } = APPS[app.app];
  return (
    <li className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-line py-4">
      <span aria-hidden className="flex size-14 items-center justify-center rounded-2xl bg-pudina">
        <Icon size={26} />
      </span>
      <div className="min-w-0 flex-1 basis-48">
        <h3 className="display text-[1.75rem]">{name}</h3>
        <p className="text-muted">
          Used {ago(app.lastUsedAt!)}. Works until {day(app.expiresAt)}.
        </p>
      </div>
      {asking ? (
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-main" onClick={onDisconnect}>
            Yes, disconnect
          </button>
          <button className="btn btn-plain" onClick={() => setAsking(false)}>
            Keep it
          </button>
        </div>
      ) : (
        <button className="btn btn-plain" aria-label={`Disconnect ${name}`} onClick={() => setAsking(true)}>
          Disconnect
        </button>
      )}
    </li>
  );
}
