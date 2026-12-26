"use client";

import { Clock, Minus, Plus, ShieldCheck, ShoppingBag, UsersRound } from "lucide-react";
import { rupees } from "@/lib/api";
import { shortName } from "@/lib/dishes";
import type { Cart, CartLine, Order } from "@/lib/types";
import { useCartEditor, type CartEditor } from "@/lib/useCartEditor";
import { DishCutout, DishPhoto } from "./DishPhoto";
import { StatusBadge } from "./OrderTracker";

interface CartProps {
  cart: Cart;
  onCart: (cart: Cart) => void;
  onReview: () => void;
  /** Genie is answering, so the cart may be about to change. */
  busy: boolean;
}

function Stepper({ line, editor }: { line: CartLine; editor: CartEditor }) {
  const button = "flex size-8 items-center justify-center rounded-full transition-colors hover:bg-current/15";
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
      <span key={line.quantity} className="min-w-6 animate-bump text-center font-bold">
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
function CartNotes({ cart, editor }: { cart: Cart; editor: CartEditor }) {
  return (
    <>
      {editor.problems.map((text) => (
        <p key={text} role="alert" className="rounded-xl bg-bad-soft px-3.5 py-2.5 leading-snug text-bad">
          {text}
        </p>
      ))}
      {editor.dropLimit && (
        <button className="btn btn-plain" disabled={editor.saving} onClick={editor.dropLimit}>
          Drop the {rupees(cart.maxTotal!)} limit
        </button>
      )}
      {editor.shareLink && (
        <div className="rounded-xl bg-page p-3 text-ink lg:flex lg:items-center lg:gap-4 lg:py-2">
          <p className="text-[0.9375rem]">
            Link copied. Friends can add dishes that fit your diet and allergies. Only you can order.
          </p>
          <input
            readOnly
            aria-label="Group order link"
            value={editor.shareLink}
            onFocus={(event) => event.target.select()}
            className="field text-[0.9375rem] max-lg:mt-2 lg:w-72"
          />
        </div>
      )}
    </>
  );
}

/** "No soy, ₹300 limit": what the user asked for in the chat, and the cart remembers. */
const cartLimits = (cart: Cart) =>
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
        <h2 className="display text-[2.25rem]">Your cart</h2>
        <div className="mt-4 rounded-2xl bg-page px-5 py-8 text-center">
          <ShoppingBag size={28} aria-hidden className="mx-auto" />
          <p className="mt-3 font-semibold">Nothing here yet</p>
          <p className="mt-1 text-muted">Say yes to Genie, or add a dish yourself.</p>
        </div>
      </section>
    );
  }
  return (
    <section>
      <h2 className="display text-[2.25rem]">Your cart</h2>
      <p className="mt-0.5 text-muted">From {cart.restaurant?.name}</p>
      <ul className="mt-5 space-y-4">
        {cart.items.map((line) => (
          <li key={line.dishId} className="flex gap-3">
            <DishPhoto name={line.name} sizes="56px" className="size-16 rounded-2xl" />
            <div className="min-w-0 flex-1">
              <p className="leading-snug font-semibold">{line.name}</p>
              <div className="mt-1 flex items-center justify-between">
                <Stepper line={line} editor={editor} />
                <span className="font-semibold">{rupees(line.lineTotal)}</span>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-5 space-y-2 border-t-2 border-black pt-4">
        <p className="flex items-end justify-between text-lg font-bold">
          <span>Total</span>
          <span className="display text-[2.5rem]">{rupees(cart.total)}</span>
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
      <button className="btn btn-main mt-5 min-h-13 w-full" disabled={busy || editor.saving} onClick={onReview}>
        Review and order
      </button>
      <button className="btn btn-plain mt-2 min-h-13 w-full" onClick={editor.share}>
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
    <button
      className="btn bg-white/15 px-3.5 text-white hover:bg-white/30 2xl:px-5"
      onClick={editor.share}
      title="Order with friends"
    >
      <UsersRound size={18} aria-hidden />
      <span className="sr-only 2xl:not-sr-only">Order with friends</span>
    </button>
  );
  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-2 empty:hidden">
        <CartNotes cart={cart} editor={editor} />
      </div>
      <div className="flex min-h-14 items-center gap-6">
        {cart.items.length > 0 ? (
          <>
            <ul aria-label="Dishes in your cart" className="flex min-w-0 flex-1 gap-7 overflow-x-auto">
              {cart.items.map((line) => (
                <li key={line.dishId} className="flex shrink-0 items-center gap-3">
                  <DishCutout name={line.name} sizes="64px" className="h-12 w-16" />
                  <div>
                    <p className="max-w-48 truncate leading-tight font-semibold" title={line.name}>
                      {shortName(line.name)}
                    </p>
                    <Stepper line={line} editor={editor} />
                  </div>
                </li>
              ))}
            </ul>
            <div className="shrink-0 text-right leading-tight">
              <p className="display text-[2.25rem]">{rupees(cart.total)}</p>
              {limits ? (
                <p className="text-sm text-haldi">{limits}</p>
              ) : (
                <p className="text-sm text-white/75">About {cart.etaMinutes} min</p>
              )}
            </div>
            <div className="flex shrink-0 gap-2">
              {friends}
              {!isChecking && (
                <button
                  className="btn btn-bright min-h-13 px-7 text-lg"
                  disabled={busy || editor.saving}
                  onClick={onReview}
                >
                  Review and order
                </button>
              )}
            </div>
          </>
        ) : order ? (
          <>
            <DishCutout name={order.items[0]!.name} sizes="64px" className="h-12 w-16" />
            <div className="min-w-0 flex-1 leading-snug">
              <p className="truncate font-semibold">
                {order.items.map((line) => `${line.quantity} × ${line.name}`).join(", ")}
              </p>
              <p className="truncate text-white/75">
                {order.restaurant.name}, to {order.address}
              </p>
            </div>
            <StatusBadge status={order.status} />
            <p className="display text-[2.25rem]">{rupees(order.total)}</p>
          </>
        ) : (
          <>
            <div className="flex-1 leading-snug">
              <p className="text-lg font-bold">Your cart is empty</p>
              <p className="text-white/75">Say yes to Genie, or add a dish yourself.</p>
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
            <DishPhoto name={line.name} sizes="48px" className="size-12 rounded-xl" />
            {line.quantity} × {line.name}
          </li>
        ))}
      </ul>
    </section>
  );
}
