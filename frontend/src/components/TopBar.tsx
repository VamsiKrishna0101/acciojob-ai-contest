"use client";

import { MessageCircle, Plug, ReceiptText, Store, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { api } from "@/lib/api";

const LINKS = [
  { href: "/", label: "Chat", short: "Chat", Icon: MessageCircle },
  { href: "/restaurants", label: "Restaurants", short: "Food", Icon: Store },
  { href: "/orders", label: "Orders", short: "Orders", Icon: ReceiptText },
  { href: "/profile", label: "Profile", short: "Profile", Icon: UserRound },
  { href: "/connect", label: "Connect apps", short: "Connect", Icon: Plug },
];

const isCurrent = (path: string, href: string) => (href === "/" ? path === "/" : path.startsWith(href)) || undefined;

export function TopBar() {
  const path = usePathname();
  const router = useRouter();

  async function logOut() {
    await api("/auth/logout", { method: "POST" }).catch(() => {});
    router.replace("/login");
    router.refresh();
  }

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 bg-leaf-dark px-4 text-white sm:px-6">
      <Link href="/" className="mr-auto font-sign text-[1.7rem] leading-none font-semibold">
        Genie <span className="text-lg font-medium text-leaf-soft">by Twiggy</span>
      </Link>
      <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
        {LINKS.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            aria-current={isCurrent(path, href) && "page"}
            className="rounded-md px-3 py-1.5 text-[0.95rem] hover:bg-white/10 aria-[current=page]:bg-white/15 aria-[current=page]:font-semibold"
          >
            {label}
          </Link>
        ))}
      </nav>
      <button onClick={logOut} className="rounded-md px-3 py-1.5 text-[0.95rem] hover:bg-white/10">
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
      className="flex shrink-0 border-t-[1.5px] border-steel-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden [@media(max-height:480px)]:hidden"
    >
      {LINKS.map(({ href, short, Icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={isCurrent(path, href) && "page"}
          className="flex flex-1 flex-col items-center gap-0.5 pt-2 pb-1 text-[0.8rem] text-kokum-soft aria-[current=page]:font-semibold aria-[current=page]:text-leaf"
        >
          <Icon size={21} aria-hidden />
          {short}
        </Link>
      ))}
    </nav>
  );
}
