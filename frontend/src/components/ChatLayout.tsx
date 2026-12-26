import type { ReactNode } from "react";
import { TopBar } from "./Navigation";

/** Chat on the left and food on the right. On phones the food is above the chat, and makes room for the keyboard. */
export function ChatLayout({ topBar, chat, food }: { topBar?: ReactNode; chat: ReactNode; food: ReactNode }) {
  return (
    <>
      <TopBar split>{topBar}</TopBar>
      <main className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <section
          aria-label="Chat"
          className="relative flex min-h-0 flex-1 flex-col bg-page lg:w-96 lg:flex-none lg:border-r lg:border-line min-[90rem]:w-110"
        >
          {chat}
        </section>
        <section
          aria-label="Food"
          className="order-first flex max-h-[58%] min-w-0 shrink-0 flex-col overflow-hidden border-b border-line lg:order-none lg:max-h-none lg:flex-1 lg:shrink lg:border-0 [@media(max-height:480px)_and_(max-width:1023px)]:hidden"
        >
          {food}
        </section>
      </main>
    </>
  );
}
