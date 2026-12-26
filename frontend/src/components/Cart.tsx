"use client";

import { Clock, Minus, Plus, ShieldCheck, ShoppingBag, UsersRound } from "lucide-react";
import { useEffect, useState } from "react";
import { ApiError, api, errorText, rupees, toYou } from "@/lib/api";
import { shortName } from "@/lib/dishes";
import type { Cart, CartLine, Order } from "@/lib/types";
import { DishPhoto } from "./DishPhoto";
import { StatusBadge } from "./OrderTracker";

interface CartProps {
  cart: Cart;
  onCart: (cart: Cart) => void;
  onReview: () => void;
  /** Genie is answering, so the cart may be about to change. */
  busy: boolean;
}

/** Changing and sharing the cart. The rules are on the server, this keeps what they answered. */
export function useCartEditor(cart: Cart, onCart: (cart: Cart) => void) {
  const [error, setError] = useState("");
  /** The change that the user's own spending limit stopped. */
  const [overLimit, setOverLimit] = useState<{ line: CartLine; quantity: number } | null>(null);
  const [shareLink, setShareLink] = useState("");
  const [saving, setSaving] = useState(false);
  const contents = cart.items.map((item) => `${item.dishId}x${item.quantity}`).join();

  // An old error says nothing about a cart that has changed since, here or anywhere else.
  useEffect(() => {
    setError("");
    setOverLimit(null);
  }, [contents]);

  async function setQuantity(line: CartLine, quantity: number, dropLimit = false) {
    setSaving(true);
    setError("");
    setOverLimit(null);
    try {
      const body = dropLimit ? { quantity, maxTotal: null } : { quantity };
      onCart(await api<Cart>(`/cart/items/${line.dishId}`, { method: "PUT", body }));
    } catch (cause) {
      setError(errorText(cause));
      if (cause instanceof ApiError && cause.code === "OVER_MAX_TOTAL") setOverLimit({ line, quantity });
    } finally {
      setSaving(false);
    }
  }

  async function share() {
    try {
      const { code } = await api<{ code: string }>("/group", { method: "POST" });
      const url = `${window.location.origin}/g/${code}`;
      setShareLink(url);
      await navigator.clipboard?.writeText(url).catch(() => {});
    } catch (cause) {
      setError(errorText(cause));
    }
  }

  const problems = [error, ...cart.problems.map((problem) => toYou(problem.message))].filter(Boolean);
  const dropLimit = overLimit && cart.maxTotal && (() => setQuantity(overLimit.line, overLimit.quantity, true));
  return { setQuantity, saving, problems, dropLimit, share, shareLink };
}

export type CartEditor = ReturnType<typeof useCartEditor>;

export function Stepper({ line, editor }: { line: CartLine; editor: CartEditor }) {
  const button = "flex size-8 items-center justify-center rounded-md text-brand hover:bg-brand-soft";
  return (
    <span className="-ml-2 flex items-center">
      <button
        aria-label={line.quantity === 1 ? `Remove ${line.name}` : `One less ${line.name}`}
        disabled={editor.saving}
        onClick={() => editor.setQuantity(line, line.quantity - 1)}
        className={button}
      >
        <Minus size={16} aria-hidden />
      </button>
      <span key={line.quantity} className="min-w-6 animate-bump text-center font-semibold">
        {line.quantity}
      </span>
      <button
        aria-label={`One more ${line.name}`}
        disabled={editor.saving}
        onClick={() => editor.setQuantity(line, line.quantity + 1)}
        className={button}
      >
        <Plus size={16} aria-hidden />
      </button>
    </span>
  );
}

/** What the server refused, and the link for friends. Takes no room when there is nothing to say. */
export function CartNotes({ cart, editor }: { cart: Cart; editor: CartEditor }) {
  return (
    <>
      {editor.problems.map((text) => (
        <p key={text} role="alert" className="rounded-lg bg-bad-soft px-3 py-2.5 text-bad">
          {text}
        </p>
      ))}
      {editor.dropLimit && (
        <button className="btn btn-plain" disabled={editor.saving} onClick={editor.dropLimit}>
          Drop the {rupees(cart.maxTotal!)} limit
        </button>
      )}
      {editor.shareLink && (
        <div className="rounded-lg bg-page p-3 lg:flex lg:items-center lg:gap-4 lg:py-2">
          <p className="text-[0.875rem]">
            Link copied. Friends can add dishes that fit your diet and allergies. Only you can order.
          </p>
          <input
            readOnly
            aria-label="Group order link"
            value={editor.shareLink}
            onFocus={(event) => event.target.select()}
            className="field text-[0.875rem] max-lg:mt-2 lg:w-72"
          />
        </div>
      )}
    </>
  );
}

/** "No soy, ₹300 limit": what the user asked for in the chat, and the cart remembers. */
export const cartLimits = (cart: Cart) =>
  [
    cart.avoidAllergens.length > 0 && `No ${cart.avoidAllergens.join(", ").replaceAll("_", " ")}`,
    cart.maxTotal && `${rupees(cart.maxTotal)} limit`,
  ]
    .filter(Boolean)
    .join(", ");

/** The whole cart, from top to bottom. */
export function CartContents({ cart, onCart, onReview, busy }: CartProps) {
  const editor = useCartEditor(cart, onCart);
  const limits = cartLimits(cart);

  if (cart.items.length === 0) {
    return (
      <section>
        <h2 className="display text-[1.625rem]">Your cart</h2>
        <div className="mt-5 rounded-xl bg-page px-5 py-8 text-center">
          <ShoppingBag size={28} aria-hidden className="mx-auto text-muted" />
          <p className="mt-3 font-semibold">Nothing here yet</p>
          <p className="mt-1 text-muted">Say yes to Genie, or add a dish yourself.</p>
        </div>
      </section>
    );
  }
  return (
    <section>
      <h2 className="display text-[1.625rem]">Your cart</h2>
      <p className="mt-0.5 text-muted">From {cart.restaurant?.name}</p>
      <ul className="mt-5 space-y-4">
        {cart.items.map((line) => (
          <li key={line.dishId} className="flex gap-3">
            <DishPhoto name={line.name} sizes="56px" className="size-14 rounded-lg" />
            <div className="min-w-0 flex-1">
              <p className="leading-snug font-medium">{line.name}</p>
              <div className="mt-1 flex items-center justify-between">
                <Stepper line={line} editor={editor} />
                <span className="font-medium">{rupees(line.lineTotal)}</span>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-5 space-y-2 border-t border-line pt-4">
        <p className="flex items-baseline justify-between text-lg font-semibold">
          <span>Total</span>
          <span className="text-xl">{rupees(cart.total)}</span>
        </p>
        <p className="flex items-center gap-2 text-muted">
          <Clock size={16} aria-hidden /> Arrives in about {cart.etaMinutes} min
        </p>
        {limits && (
          <p className="flex items-center gap-2 text-good">
            <ShieldCheck size={16} aria-hidden className="shrink-0" /> {limits}, as you asked
          </p>
        )}
      </div>
      <div className="mt-3 space-y-2">
        <CartNotes cart={cart} editor={editor} />
      </div>
      <button className="btn btn-main mt-5 w-full" disabled={busy || editor.saving} onClick={onReview}>
        Review and order
      </button>
      <button className="btn btn-plain mt-2 w-full" onClick={editor.share}>
        <UsersRound size={18} aria-hidden /> Order with friends
      </button>
    </section>
  );
}

/** The cart as one line below the food. */
export function CartRow({
  cart,
  onCart,
  onReview,
  busy,
  order,
  isChecking,
}: CartProps & {
  order?: Order;
  /** The order is on the page to be confirmed, so there is nothing left to review. */
  isChecking: boolean;
}) {
  const editor = useCartEditor(cart, onCart);
  const limits = cartLimits(cart);
  const friends = (
    <button className="btn btn-plain px-3.5 2xl:px-4.5" onClick={editor.share} title="Order with friends">
      <UsersRound size={18} aria-hidden />
      <span className="sr-only 2xl:not-sr-only">Order with friends</span>
    </button>
  );
  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-2 empty:hidden">
        <CartNotes cart={cart} editor={editor} />
      </div>
      <div className="flex min-h-12 items-center gap-5">
        {cart.items.length > 0 ? (
          <>
            <ul aria-label="Dishes in your cart" className="flex min-w-0 flex-1 gap-7 overflow-x-auto">
              {cart.items.map((line) => (
                <li key={line.dishId} className="flex shrink-0 items-center gap-3">
                  <DishPhoto name={line.name} sizes="48px" className="size-12 rounded-lg" />
                  <div>
                    <p className="max-w-48 truncate leading-tight font-medium" title={line.name}>
                      {shortName(line.name)}
                    </p>
                    <Stepper line={line} editor={editor} />
                  </div>
                </li>
              ))}
            </ul>
            <div className="shrink-0 text-right leading-tight">
              <p className="text-[1.375rem] font-semibold">{rupees(cart.total)}</p>
              {limits ? (
                <p className="text-[0.8125rem] text-good">{limits}</p>
              ) : (
                <p className="text-[0.8125rem] text-muted">About {cart.etaMinutes} min</p>
              )}
            </div>
            <div className="flex shrink-0 gap-2">
              {friends}
              {!isChecking && (
                <button className="btn btn-main px-6" disabled={busy || editor.saving} onClick={onReview}>
                  Review and order
                </button>
              )}
            </div>
          </>
        ) : order ? (
          <>
            <DishPhoto name={order.items[0]!.name} sizes="48px" className="size-12 rounded-lg" />
            <div className="min-w-0 flex-1 leading-snug">
              <p className="truncate font-semibold">
                {order.items.map((line) => `${line.quantity} × ${line.name}`).join(", ")}
              </p>
              <p className="truncate text-muted">
                {order.restaurant.name}, to {order.address}
              </p>
            </div>
            <StatusBadge status={order.status} />
            <p className="text-[1.375rem] font-semibold">{rupees(order.total)}</p>
          </>
        ) : (
          <>
            <div className="flex-1 leading-snug">
              <p className="font-semibold">Your cart is empty</p>
              <p className="text-muted">Say yes to Genie, or add a dish yourself.</p>
            </div>
            {friends}
          </>
        )}
      </div>
    </>
  );
}

/** The order that is on its way. */
export function OrderSummary({ order }: { order: Order }) {
  return (
    <section>
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-base">Your order</h2>
        <StatusBadge status={order.status} />
      </div>
      <p className="mt-1 text-muted">
        {order.restaurant.name}, {rupees(order.total)}, about {order.etaMinutes} min
      </p>
      <ul className="mt-3 space-y-2">
        {order.items.map((line) => (
          <li key={line.dishId} className="flex items-center gap-3">
            <DishPhoto name={line.name} sizes="40px" className="size-10 rounded-lg" />
            {line.quantity} × {line.name}
          </li>
        ))}
      </ul>
    </section>
  );
}
