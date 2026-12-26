"use client";

import { ShoppingBag, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, type ReactNode, type RefObject } from "react";
import { rupees } from "@/lib/api";
import { leaveForGenie } from "@/lib/handoff";
import { askForPreview, type Order } from "@/lib/types";
import type { CartState } from "@/lib/useCart";
import { CartContents, LatestOrder, PastOrders } from "./Cart";

const isActive = (order: Order) => !["DELIVERED", "CANCELLED"].includes(order.status);

interface PanelProps {
  state: CartState;
  /** Genie is answering, so the cart may be about to change. */
  busy?: boolean;
  /** Ordering always goes through the chat, with a preview and a yes. */
  onSay: (text: string) => void;
  sheet: RefObject<HTMLDialogElement | null>;
}

/** The cart and the latest order: beside the page, or as a sheet on phones. */
export function CartPanel({ state: { cart, setCart, orders, ready }, busy = false, onSay, sheet }: PanelProps) {
  const activeOrder = orders.find(isActive);
  const shownOrder = activeOrder ?? (cart.items.length === 0 ? orders[0] : undefined);
  const say = (text: string) => {
    sheet.current?.close();
    onSay(text);
  };

  const contents = ready ? (
    <div className="space-y-6 *:not-first:border-t *:not-first:border-line *:not-first:pt-6">
      <CartContents cart={cart} onCart={setCart} busy={busy} onReview={() => say(askForPreview(cart))} />
      {shownOrder && <LatestOrder key={shownOrder.id} order={shownOrder} />}
      <PastOrders
        orders={orders.filter((order) => order !== shownOrder && order.status === "DELIVERED").slice(0, 3)}
        busy={busy}
        onAgain={say}
      />
    </div>
  ) : (
    <div aria-hidden className="space-y-4">
      <div className="skeleton h-6 w-28" />
      <div className="skeleton h-40" />
    </div>
  );

  return (
    <>
      <aside
        aria-label="Your cart"
        className="hidden w-80 shrink-0 overflow-y-auto border-l border-line p-6 lg:block xl:w-[22.5rem]"
      >
        {contents}
      </aside>
      <dialog
        ref={sheet}
        aria-label="Your cart"
        onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
        className="mt-auto mb-0 max-h-[88dvh] w-full max-w-none animate-sheet overflow-y-auto rounded-t-2xl px-5 pt-5 pb-8 text-ink backdrop:bg-ink/50 lg:hidden"
      >
        <button
          aria-label="Close the cart"
          onClick={() => sheet.current?.close()}
          className="absolute top-3 right-3 flex size-11 items-center justify-center rounded-lg text-muted hover:bg-page"
        >
          <X size={22} aria-hidden />
        </button>
        {contents}
      </dialog>
    </>
  );
}

/** On phones the cart opens from here. An empty cart takes no room. */
export function CartButton({ state: { cart, orders }, sheet }: Pick<PanelProps, "state" | "sheet">) {
  const count = cart.items.reduce((total, line) => total + line.quantity, 0);
  const activeOrder = orders.find(isActive);
  if (count === 0 && !activeOrder) return null;
  return (
    <button
      onClick={() => sheet.current?.showModal()}
      className="btn btn-main mx-4 mb-2 shrink-0 justify-start lg:hidden"
    >
      <ShoppingBag size={18} aria-hidden />
      <span className="flex-1 truncate text-left">
        {count > 0
          ? `${count} ${count === 1 ? "dish" : "dishes"} in your cart`
          : `Your order from ${activeOrder!.restaurant.name}`}
      </span>
      {count > 0 && <span>{rupees(cart.total)}</span>}
    </button>
  );
}

/** A page outside the chat, with the cart next to it. */
export function PageWithCart({ state, children }: { state: CartState; children: ReactNode }) {
  const router = useRouter();
  const sheet = useRef<HTMLDialogElement>(null);
  return (
    <div className="flex min-h-0 flex-1">
      <div className="flex min-w-0 flex-1 flex-col">
        <main className="min-h-0 flex-1 overflow-y-auto">{children}</main>
        <div className="flex flex-col bg-white pt-2 empty:hidden lg:hidden">
          <CartButton state={state} sheet={sheet} />
        </div>
      </div>
      <CartPanel
        state={state}
        sheet={sheet}
        onSay={(text) => {
          leaveForGenie(text);
          router.push("/");
        }}
      />
    </div>
  );
}
