"use client";

import { ShoppingBag, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, type ReactNode } from "react";
import { rupees } from "@/lib/api";
import type { Board } from "@/lib/board";
import { leaveForGenie } from "@/lib/handoff";
import { askForPreview, type Order } from "@/lib/types";
import type { CartState } from "@/lib/useCart";
import { CartContents, CartRow, OrderSummary } from "./Cart";

const isActive = (order: Order) => !["DELIVERED", "CANCELLED"].includes(order.status);

/**
 * The live cart below the food, or the order on its way when the cart is empty.
 * On phones it is a button that opens the cart, and an empty cart takes no room.
 */
export function CartBar({
  state: { cart, setCart, orders, ready },
  busy = false,
  inView,
  onSay,
}: {
  state: CartState;
  busy?: boolean;
  /** What the page above already shows in full, so this does not repeat it. */
  inView?: Board["kind"];
  /** Ordering always goes through the chat, with a preview and a yes. */
  onSay: (text: string) => void;
}) {
  const sheet = useRef<HTMLDialogElement>(null);
  const order = orders.find(isActive);
  const count = cart.items.reduce((total, line) => total + line.quantity, 0);
  const hasButton = count > 0 ? inView !== "check" : order && inView !== "order";
  const review = () => {
    sheet.current?.close();
    onSay(askForPreview(cart));
  };

  return (
    <>
      <aside
        aria-label="Your cart"
        className="hidden shrink-0 border-t border-line bg-white px-8 py-3.5 lg:block xl:px-10"
      >
        {ready ? (
          <CartRow
            cart={cart}
            onCart={setCart}
            onReview={review}
            busy={busy}
            order={order}
            isChecking={inView === "check"}
          />
        ) : (
          <div aria-hidden className="skeleton h-12" />
        )}
      </aside>

      {hasButton && (
        <div className="flex shrink-0 bg-white px-4 py-2 lg:hidden">
          <button onClick={() => sheet.current?.showModal()} className="btn btn-main min-w-0 flex-1 justify-start">
            <ShoppingBag size={18} aria-hidden />
            <span className="flex-1 truncate text-left">
              {count > 0
                ? `${count} ${count === 1 ? "dish" : "dishes"} in your cart`
                : `Your order from ${order!.restaurant.name}`}
            </span>
            {count > 0 && <span>{rupees(cart.total)}</span>}
          </button>
        </div>
      )}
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
        <div className="space-y-6 *:not-first:border-t *:not-first:border-line *:not-first:pt-6">
          <CartContents cart={cart} onCart={setCart} onReview={review} busy={busy} />
          {order && <OrderSummary order={order} />}
        </div>
      </dialog>
    </>
  );
}

/** A page outside the chat, with the cart below it. */
export function PageWithCart({ state, children }: { state: CartState; children: ReactNode }) {
  const router = useRouter();
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <main className="min-h-0 flex-1 overflow-y-auto">{children}</main>
      <CartBar
        state={state}
        onSay={(text) => {
          leaveForGenie(text);
          router.push("/");
        }}
      />
    </div>
  );
}
