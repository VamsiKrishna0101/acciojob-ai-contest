import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "./Logo";
import { PageLinks } from "./Navigation";

/** Chat on the left and food on the right. On phones the food is above the chat, and makes room for the keyboard. */
export function ChatLayout({ topBar, chat, food }: { topBar?: ReactNode; chat: ReactNode; food: ReactNode }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-[24rem_minmax(0,1fr)] lg:grid-rows-[auto_minmax(0,1fr)] min-[90rem]:grid-cols-[26rem_minmax(0,1fr)]">
      <header className="flex h-14 shrink-0 items-center justify-between px-4 lg:h-16 lg:px-7">
        <Link href="/" className="rounded-lg">
          <Logo />
        </Link>
        {topBar}
      </header>
      <main className="flex min-h-0 flex-1 flex-col lg:contents">
        <section aria-label="Chat" className="relative flex min-h-0 flex-1 flex-col lg:col-start-1 lg:row-start-2">
          {chat}
        </section>
        <section
          aria-label="Food"
          className="relative order-first flex max-h-[60%] min-w-0 shrink-0 flex-col overflow-hidden lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:max-h-none [@media(max-height:480px)_and_(max-width:1023px)]:hidden"
        >
          {food}
        </section>
      </main>
      {/* On the colour of the dish. */}
      <div className="z-10 col-start-2 row-start-1 self-center justify-self-end pr-6 max-lg:hidden">
        <PageLinks />
      </div>
    </div>
  );
}
