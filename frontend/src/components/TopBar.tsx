"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { api } from "@/lib/api";

const LINKS = [
  { href: "/", label: "Order" },
  { href: "/profile", label: "Profile" },
  { href: "/connect", label: "Connect apps" },
];

export function TopBar() {
  const path = usePathname();
  const router = useRouter();

  async function logOut() {
    await api("/auth/logout", { method: "POST" }).catch(() => {});
    router.replace("/login");
    router.refresh();
  }

  return (
    <header className="flex h-14 shrink-0 items-center gap-1 bg-leaf-dark px-3 text-white sm:gap-2 sm:px-6">
      <Link href="/" className="mr-auto font-sign text-[1.7rem] leading-none font-semibold">
        Genie <span className="hidden text-lg font-medium text-leaf-soft sm:inline">by Twiggy</span>
      </Link>
      <nav aria-label="Main" className="flex items-center gap-1">
        {LINKS.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            aria-current={path === href ? "page" : undefined}
            className="rounded-md px-2.5 py-1.5 text-[0.95rem] hover:bg-white/10 aria-[current=page]:bg-white/15 aria-[current=page]:font-semibold sm:px-3"
          >
            {label}
          </Link>
        ))}
        <button onClick={logOut} className="rounded-md px-2.5 py-1.5 text-[0.95rem] hover:bg-white/10 sm:px-3">
          Log out
        </button>
      </nav>
    </header>
  );
}
