"use client";

import { ReceiptText, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, type ReactNode, type RefObject } from "react";
import { rupees } from "@/lib/api";
import { leaveForGenie } from "@/lib/handoff";
import { askForPreview, type Order } from "@/lib/types";
import type { TicketState } from "@/lib/useTicket";
import { CartTicket, OrderTicket, PastOrders } from "./Ticket";

const isActive = (order: Order) => !["DELIVERED", "CANCELLED"].includes(order.status);

interface PanelProps {
  ticket: TicketState;
  /** Genie is answering, so the ticket may be about to change. */
  busy?: boolean;
  /** Ordering always goes through the chat, with a preview and a yes. */
  onSay: (text: string) => void;
  sheet: RefObject<HTMLDialogElement | null>;
}

/** The kitchen rail with the user's tickets: beside the page, or as a sheet on phones. */
export function TicketPanel({ ticket: { cart, setCart, orders, ready }, busy = false, onSay, sheet }: PanelProps) {
  const activeOrder = orders.find(isActive);
  const shownOrder = activeOrder ?? (cart.items.length === 0 ? orders[0] : undefined);
  const say = (text: string) => {
    sheet.current?.close();
    onSay(text);
  };

  const tickets = ready && (
    <div className="space-y-5">
      {(cart.items.length > 0 || !shownOrder) && (
        <CartTicket cart={cart} onCart={setCart} busy={busy} onReview={() => say(askForPreview(cart))} />
      )}
      {shownOrder && <OrderTicket key={shownOrder.id} order={shownOrder} />}
      <PastOrders
        orders={orders.filter((order) => order !== shownOrder && order.status === "DELIVERED").slice(0, 3)}
        busy={busy}
        onAgain={say}
      />
    </div>
  );

  return (
    <>
      <aside aria-label="Your ticket" className="hidden w-[25rem] shrink-0 overflow-y-auto bg-leaf px-6 pb-8 lg:block">
        {/* The steel rail the kitchen hangs its tickets from. */}
        <div aria-hidden className="sticky top-0 z-10 -mx-6 h-5 border-b-4 border-leaf-dark bg-steel-line" />
        {tickets}
      </aside>
      <dialog
        ref={sheet}
        aria-label="Your ticket"
        onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
        className="mt-auto mb-0 max-h-[85dvh] w-full max-w-none overflow-y-auto bg-leaf px-4 pb-6 text-kokum backdrop:bg-kokum/60 lg:hidden"
      >
        <button
          aria-label="Close the ticket"
          onClick={() => sheet.current?.close()}
          className="ml-auto flex size-12 items-center justify-center text-white"
        >
          <X size={24} aria-hidden />
        </button>
        {tickets}
      </dialog>
    </>
  );
}

/** On phones the ticket opens from here. */
export function TicketButton({ ticket: { cart, orders }, sheet }: Pick<PanelProps, "ticket" | "sheet">) {
  const count = cart.items.reduce((total, line) => total + line.quantity, 0);
  const activeOrder = orders.find(isActive);
  return (
    <button
      onClick={() => sheet.current?.showModal()}
      className="mx-4 mb-2 flex shrink-0 items-center gap-2 rounded-lg bg-leaf-dark px-4 pt-2.5 pb-2 text-left text-white lg:hidden"
    >
      <ReceiptText size={18} aria-hidden />
      <span className="flex-1">
        {count > 0
          ? `${count} ${count === 1 ? "dish" : "dishes"} on your ticket`
          : activeOrder
            ? `Your order from ${activeOrder.restaurant.name}`
            : "Your ticket is empty"}
      </span>
      {count > 0 && <span className="font-sign text-xl font-semibold">{rupees(cart.total)}</span>}
    </button>
  );
}

/** A page outside the chat, with the ticket next to it. */
export function PageWithTicket({ ticket, children }: { ticket: TicketState; children: ReactNode }) {
  const router = useRouter();
  const sheet = useRef<HTMLDialogElement>(null);
  return (
    <div className="flex min-h-0 flex-1">
      <div className="flex min-w-0 flex-1 flex-col">
        <main className="min-h-0 flex-1 overflow-y-auto">{children}</main>
        <div className="flex flex-col pt-2 lg:hidden">
          <TicketButton ticket={ticket} sheet={sheet} />
        </div>
      </div>
      <TicketPanel
        ticket={ticket}
        sheet={sheet}
        onSay={(text) => {
          leaveForGenie(text);
          router.push("/");
        }}
      />
    </div>
  );
}
