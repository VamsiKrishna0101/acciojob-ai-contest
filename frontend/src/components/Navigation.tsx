"use client";

import { MessageCircle, Plug, ReceiptText, Store, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "./Logo";

const LINKS = [
  { href: "/", label: "Chat", short: "Chat", Icon: MessageCircle },
  { href: "/restaurants", label: "Restaurants", short: "Food", Icon: Store },
  { href: "/orders", label: "Orders", short: "Orders", Icon: ReceiptText },
  { href: "/connect", label: "Connect apps", short: "Connect", Icon: Plug },
  { href: "/profile", label: "Profile", short: "Profile", Icon: UserRound },
];

const isCurrent = (path: string, href: string) => (href === "/" ? path === "/" : path.startsWith(href)) || undefined;

export function PageLinks() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="flex items-center gap-1">
      {LINKS.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={isCurrent(path, href) && "page"}
          className="flex min-h-10 items-center rounded-full px-3.5 font-semibold underline-offset-8 hover:underline aria-[current=page]:underline aria-[current=page]:decoration-[3px]"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

/** The top of every page but the chat, which has its own in ChatLayout. */
export function TopBar() {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between px-4 lg:h-16 lg:px-7">
      <Link href="/" className="rounded-lg">
        <Logo />
      </Link>
      <div className="max-lg:hidden">
        <PageLinks />
      </div>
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
          className="flex flex-1 flex-col items-center gap-1 pt-2 pb-1.5 text-xs font-semibold text-muted aria-[current=page]:text-ink"
        >
          <Icon size={21} aria-hidden />
          {short}
        </Link>
      ))}
    </nav>
  );
}
