"use client";

import { LogOut, MessageCircle, Plug, ReceiptText, Store, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { DIETS, type Profile } from "@/lib/types";
import { Logo, LogoMark } from "./Logo";

const LINKS = [
  { href: "/", label: "Chat", short: "Chat", Icon: MessageCircle },
  { href: "/restaurants", label: "Restaurants", short: "Food", Icon: Store },
  { href: "/orders", label: "Orders", short: "Orders", Icon: ReceiptText },
  { href: "/profile", label: "Profile", short: "Profile", Icon: UserRound },
  { href: "/connect", label: "Connect apps", short: "Connect", Icon: Plug },
];

const isCurrent = (path: string, href: string) => (href === "/" ? path === "/" : path.startsWith(href)) || undefined;

function useLogOut() {
  const router = useRouter();
  return async () => {
    await api("/auth/logout", { method: "POST" }).catch(() => {});
    router.replace("/login");
    router.refresh();
  };
}

/** On laptops. Between 768 and 1280 pixels it shows only the icons. */
export function Sidebar() {
  const path = usePathname();
  const logOut = useLogOut();
  const [profile, setProfile] = useState<Profile | null>(null);
  useEffect(() => {
    api<Profile>("/profile").then(setProfile, () => {});
  }, [path]);

  return (
    <header className="hidden w-19 shrink-0 flex-col bg-deep px-3 py-5 text-white md:flex xl:w-60 xl:px-4">
      <Link href="/" aria-label="Genie by Twiggy" className="mx-auto rounded-lg xl:mx-2">
        <span className="hidden xl:block">
          <Logo onDark />
        </span>
        <span className="xl:hidden">
          <LogoMark size={36} onDark />
        </span>
      </Link>
      <nav aria-label="Main" className="mt-8 space-y-1">
        {LINKS.map(({ href, label, Icon }) => (
          <Link
            key={href}
            href={href}
            title={label}
            aria-current={isCurrent(path, href) && "page"}
            className="flex min-h-11 items-center justify-center gap-3 rounded-lg px-3 font-medium text-white/75 transition-colors hover:bg-white/8 hover:text-white focus-visible:outline-white aria-[current=page]:bg-white/14 aria-[current=page]:text-white xl:justify-start"
          >
            <Icon size={20} aria-hidden />
            <span className="sr-only xl:not-sr-only">{label}</span>
          </Link>
        ))}
      </nav>

      <div className="mt-auto border-t border-white/15 pt-4">
        {profile && (
          <div className="mb-2 hidden items-center gap-2.5 px-1 xl:flex">
            <span
              aria-hidden
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white font-semibold text-brand"
            >
              {(profile.name ?? "You")[0]}
            </span>
            <span className="min-w-0 leading-snug">
              <span className="block truncate font-semibold">{profile.name ?? "Your account"}</span>
              <span className="block truncate text-[0.8125rem] text-white/75">
                {DIETS.find(({ value }) => value === profile.diet)?.label} in {profile.city}
              </span>
            </span>
          </div>
        )}
        <button
          onClick={logOut}
          title="Log out"
          className="flex min-h-11 w-full items-center justify-center gap-3 rounded-lg px-3 font-medium text-white/75 hover:bg-white/8 hover:text-white focus-visible:outline-white xl:justify-start"
        >
          <LogOut size={20} aria-hidden />
          <span className="sr-only xl:not-sr-only">Log out</span>
        </button>
      </div>
    </header>
  );
}

export function PhoneBar() {
  const logOut = useLogOut();
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-line px-4 md:hidden">
      <Link href="/" className="rounded-lg">
        <Logo />
      </Link>
      <button onClick={logOut} className="-mr-2 min-h-11 rounded-lg px-2 font-medium text-muted">
        Log out
      </button>
    </header>
  );
}

/** The same links on phones, in reach of a thumb. Hidden when the keyboard leaves no room. */
export function TabBar() {
  const path = usePathname();
  return (
    <nav
      aria-label="Main"
      className="flex shrink-0 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden [@media(max-height:480px)]:hidden"
    >
      {LINKS.map(({ href, short, Icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={isCurrent(path, href) && "page"}
          className="flex flex-1 flex-col items-center gap-1 pt-2 pb-1.5 text-xs font-medium text-muted aria-[current=page]:text-brand"
        >
          <Icon size={21} aria-hidden />
          {short}
        </Link>
      ))}
    </nav>
  );
}
