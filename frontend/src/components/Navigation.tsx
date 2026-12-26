"use client";

import { MessageCircle, Plug, ReceiptText, Store, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Logo } from "./Logo";

const LINKS = [
  { href: "/", label: "Chat", short: "Chat", Icon: MessageCircle },
  { href: "/restaurants", label: "Restaurants", short: "Food", Icon: Store },
  { href: "/orders", label: "Orders", short: "Orders", Icon: ReceiptText },
  { href: "/connect", label: "Connect apps", short: "Connect", Icon: Plug },
  { href: "/profile", label: "Profile", short: "Profile", Icon: UserRound },
];

const isCurrent = (path: string, href: string) => (href === "/" ? path === "/" : path.startsWith(href)) || undefined;

/** The top of every page. On the chat page (`split`) its left part continues the chat below it. */
export function TopBar({ split = false, children }: { split?: boolean; children?: ReactNode }) {
  const path = usePathname();
  return (
    <header className={`flex h-14 shrink-0 border-b border-line lg:h-16 ${split ? "lg:border-b-0" : ""}`}>
      <div
        className={`flex flex-1 items-center justify-between px-4 lg:flex-none ${split ? "bg-page lg:w-96 lg:border-r lg:border-line lg:px-7 min-[90rem]:w-110" : "lg:px-8"}`}
      >
        <Link href="/" className="rounded-lg text-brand">
          <Logo />
        </Link>
        {children}
      </div>
      <nav aria-label="Main" className="ml-auto hidden items-center gap-1 px-6 lg:flex">
        {LINKS.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            aria-current={isCurrent(path, href) && "page"}
            className="flex min-h-10 items-center rounded-lg px-3.5 text-muted transition-colors hover:text-ink aria-[current=page]:font-semibold aria-[current=page]:text-ink"
          >
            {label}
          </Link>
        ))}
      </nav>
    </header>
  );
}

/** The same links on phones, in reach of a thumb. Hidden when the keyboard leaves no room. */
export function TabBar() {
  const path = usePathname();
  return (
    <nav
      aria-label="Main"
      className="flex shrink-0 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden [@media(max-height:480px)]:hidden"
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
