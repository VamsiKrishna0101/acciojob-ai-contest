"use client";

import { Clock, Minus, Plus, ShieldCheck, ShoppingBag, UsersRound } from "lucide-react";
import { useEffect, useState } from "react";
import { ApiError, api, errorText, rupees, toYou } from "@/lib/api";
import type { Cart, CartLine, Order } from "@/lib/types";
import { DishPhoto } from "./DishPhoto";
import { StatusBadge } from "./OrderTracker";

const stepper = "flex size-8 items-center justify-center rounded-md text-brand hover:bg-brand-soft";

export function CartContents({
  cart,
  onCart,
  onReview,
  busy,
}: {
  cart: Cart;
  onCart: (cart: Cart) => void;
  onReview: () => void;
  busy: boolean;
}) {
  const [error, setError] = useState("");
  /** The change that the user's own spending limit stopped. */
  const [overLimit, setOverLimit] = useState<{ line: CartLine; quantity: number } | null>(null);
  const [shared, setShared] = useState("");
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
      setShared(url);
      await navigator.clipboard?.writeText(url).catch(() => {});
    } catch (cause) {
      setError(errorText(cause));
    }
  }

  if (cart.items.length === 0) {
    return (
      <section>
        <h2 className="display text-[1.625rem]">Your cart</h2>
        <div className="mt-5 rounded-xl bg-page px-5 py-8 text-center">
          <ShoppingBag size={28} aria-hidden className="mx-auto text-muted" />
          <p className="mt-3 font-semibold">Nothing here yet</p>
          <p className="mt-1 text-muted">Tell Genie what you feel like eating, or add dishes from Restaurants.</p>
        </div>
      </section>
    );
  }

  const limits = [
    cart.avoidAllergens.length > 0 && `No ${cart.avoidAllergens.join(", ").replaceAll("_", " ")}`,
    cart.maxTotal && `${rupees(cart.maxTotal)} limit`,
  ].filter(Boolean);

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
                <span className="-ml-2 flex items-center">
                  <button
                    aria-label={line.quantity === 1 ? `Remove ${line.name}` : `One less ${line.name}`}
                    disabled={saving}
                    onClick={() => setQuantity(line, line.quantity - 1)}
                    className={stepper}
                  >
                    <Minus size={16} aria-hidden />
                  </button>
                  <span key={line.quantity} className="min-w-6 animate-bump text-center font-semibold">
                    {line.quantity}
                  </span>
                  <button
                    aria-label={`One more ${line.name}`}
                    disabled={saving}
                    onClick={() => setQuantity(line, line.quantity + 1)}
                    className={stepper}
                  >
                    <Plus size={16} aria-hidden />
                  </button>
                </span>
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
        {limits.length > 0 && (
          <p className="flex items-center gap-2 text-good">
            <ShieldCheck size={16} aria-hidden className="shrink-0" /> {limits.join(", ")}, as you asked
          </p>
        )}
      </div>
      {[error, ...cart.problems.map((problem) => toYou(problem.message))].filter(Boolean).map((text) => (
        <p key={text} role="alert" className="mt-3 rounded-lg bg-bad-soft px-3 py-2.5 text-bad">
          {text}
        </p>
      ))}
      {overLimit && cart.maxTotal && (
        <button
          className="btn btn-plain mt-2 w-full"
          disabled={saving}
          onClick={() => setQuantity(overLimit.line, overLimit.quantity, true)}
        >
          Drop the {rupees(cart.maxTotal)} limit
        </button>
      )}

      <button className="btn btn-main mt-5 w-full" disabled={busy || saving} onClick={onReview}>
        Review and order
      </button>
      <button className="btn btn-plain mt-2 w-full" onClick={share}>
        <UsersRound size={18} aria-hidden /> Order with friends
      </button>
      {shared && (
        <div className="mt-3 rounded-lg bg-page p-3">
          <p className="text-[0.8125rem]">
            Link copied. Friends can add dishes that fit your diet and allergies. Only you can order.
          </p>
          <input
            readOnly
            aria-label="Group order link"
            value={shared}
            onFocus={(e) => e.target.select()}
            className="field mt-2 text-[0.8125rem]"
          />
        </div>
      )}
    </section>
  );
}

/** The order that is on its way, or the last one. */
export function LatestOrder({ order }: { order: Order }) {
  const isOver = order.status === "DELIVERED" || order.status === "CANCELLED";
  return (
    <section>
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-base">{isOver ? "Last order" : "Your order"}</h2>
        <StatusBadge status={order.status} />
      </div>
      <p className="mt-1 text-muted">
        {order.restaurant.name}, {rupees(order.total)}
        {!isOver && `, about ${order.etaMinutes} min`}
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

/** Earlier orders, one tap away from being ordered again through the chat. */
export function PastOrders({
  orders,
  busy,
  onAgain,
}: {
  orders: Order[];
  busy: boolean;
  onAgain: (text: string) => void;
}) {
  if (orders.length === 0) return null;
  return (
    <section>
      <h2 className="text-base">Order again</h2>
      <ul className="mt-3 space-y-4">
        {orders.map((order) => {
          const dishes = order.items.map((line) => `${line.quantity} ${line.name}`).join(" and ");
          return (
            <li key={order.id} className="flex items-center gap-3">
              <DishPhoto name={order.items[0]!.name} sizes="40px" className="size-10 rounded-lg" />
              <span className="min-w-0 flex-1 leading-snug">
                <span className="block truncate font-medium">{order.restaurant.name}</span>
                <span className="block truncate text-[0.8125rem] text-muted">{dishes}</span>
              </span>
              <button
                disabled={busy}
                aria-label={`Order again from ${order.restaurant.name}`}
                onClick={() => onAgain(`Order ${dishes} from ${order.restaurant.name} again`)}
                className="btn btn-plain min-h-9 shrink-0 px-3 text-[0.8125rem]"
              >
                Order
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
