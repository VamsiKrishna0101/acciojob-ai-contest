"use client";

import { Minus, Plus, UsersRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ApiError, api, errorText, rupees, toYou } from "@/lib/api";
import type { Cart, CartLine, Order } from "@/lib/types";

/** The live cart, as a kitchen order ticket hanging from the rail. */
export function CartTicket({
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
  const paper = useRef<HTMLDivElement>(null);
  const contents = cart.items.map((item) => `${item.dishId}x${item.quantity}`).join();

  // The ticket swings when its contents change, wherever the change came from.
  useEffect(() => {
    const element = paper.current;
    if (!element) return;
    element.classList.remove("animate-ticket-nudge");
    void element.offsetWidth; // Restarts the animation.
    element.classList.add("animate-ticket-nudge");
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
      <div className="ticket-paper origin-top px-5 pt-5">
        <h2 className="text-2xl">Your ticket is empty</h2>
        <p className="mt-1 text-kokum-soft">Tell Genie what you feel like eating, or pick dishes under Restaurants.</p>
      </div>
    );
  }

  return (
    <div ref={paper} className="ticket-paper origin-top px-5 pt-5">
      <h2 className="text-[1.75rem]">{cart.restaurant?.name}</h2>
      <ul className="mt-3 divide-y divide-dashed divide-steel-line border-y border-dashed border-steel-line">
        {cart.items.map((line) => (
          <li key={line.dishId} className="flex items-center gap-3 py-2.5">
            <span className="min-w-0 flex-1 leading-snug">{line.name}</span>
            <span className="flex items-center rounded-md border-[1.5px] border-steel-line">
              <button
                aria-label={line.quantity === 1 ? `Remove ${line.name}` : `One less ${line.name}`}
                disabled={saving}
                onClick={() => setQuantity(line, line.quantity - 1)}
                className="p-2 hover:bg-steel"
              >
                <Minus size={14} aria-hidden />
              </button>
              <span className="min-w-6 text-center font-sign text-lg font-semibold tabular-nums">{line.quantity}</span>
              <button
                aria-label={`One more ${line.name}`}
                disabled={saving}
                onClick={() => setQuantity(line, line.quantity + 1)}
                className="p-2 hover:bg-steel"
              >
                <Plus size={14} aria-hidden />
              </button>
            </span>
            <span className="w-16 text-right tabular-nums">{rupees(line.lineTotal)}</span>
          </li>
        ))}
      </ul>

      <div className="mt-3 flex items-baseline justify-between">
        <span className="text-kokum-soft">Arrives in about {cart.etaMinutes} min</span>
        <span className="font-sign text-3xl font-semibold tabular-nums">{rupees(cart.total)}</span>
      </div>

      {(cart.avoidAllergens.length > 0 || cart.maxTotal) && (
        <p className="mt-1 text-[0.95rem] text-leaf">
          {[
            cart.avoidAllergens.length > 0 && `No ${cart.avoidAllergens.join(", ").replaceAll("_", " ")}`,
            cart.maxTotal && `${rupees(cart.maxTotal)} limit`,
          ]
            .filter(Boolean)
            .join(", ")}
          , as you asked
        </p>
      )}
      {[error, ...cart.problems.map((problem) => toYou(problem.message))].filter(Boolean).map((text) => (
        <p key={text} role="alert" className="mt-2 rounded-md bg-mirchi-soft px-3 py-2 text-[0.95rem] text-mirchi">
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

      <button className="btn btn-main mt-4 w-full" disabled={busy || saving} onClick={onReview}>
        Review and order
      </button>
      <button className="btn btn-plain mt-2 w-full" onClick={share}>
        <UsersRound size={18} aria-hidden /> Order with friends
      </button>
      {shared && (
        <div className="mt-2 text-[0.95rem]">
          <p>Link copied. Friends can add dishes that fit your diet and allergies. Only you can order.</p>
          <input
            readOnly
            aria-label="Group order link"
            value={shared}
            onFocus={(e) => e.target.select()}
            className="field mt-1 text-sm"
          />
        </div>
      )}
    </div>
  );
}

/** An order that was placed: the same ticket, stamped. */
export function OrderTicket({ order }: { order: Order }) {
  return (
    <div className="ticket-paper relative animate-ticket-drop px-5 pt-5">
      <h2 className="pr-24 text-2xl">{order.restaurant.name}</h2>
      <p
        className={`absolute top-4 right-4 animate-stamp rounded border-[3px] px-2 pt-1 font-sign text-xl leading-none font-semibold ${order.status === "CANCELLED" ? "border-mirchi text-mirchi" : "border-leaf text-leaf"}`}
      >
        {order.status === "CANCELLED" ? "Cancelled" : order.status === "DELIVERED" ? "Delivered" : "Placed"}
      </p>
      <ul className="mt-3 text-[0.95rem]">
        {order.items.map((line) => (
          <li key={line.dishId}>
            {line.quantity} × {line.name}
          </li>
        ))}
      </ul>
      <p className="mt-2 flex items-baseline justify-between text-kokum-soft">
        <span>About {order.etaMinutes} min</span>
        <span className="font-sign text-xl font-semibold text-kokum tabular-nums">{rupees(order.total)}</span>
      </p>
    </div>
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
    <section className="text-white">
      <h2 className="text-2xl">Earlier orders</h2>
      <ul className="mt-1 divide-y divide-white/20">
        {orders.map((order) => {
          const dishes = order.items.map((line) => `${line.quantity} ${line.name}`).join(" and ");
          return (
            <li key={order.id} className="flex items-center gap-3 py-2.5">
              <span className="min-w-0 flex-1 leading-snug">
                {order.restaurant.name}
                <span className="block text-sm text-leaf-soft">{dishes}</span>
              </span>
              <button
                disabled={busy}
                aria-label={`Order again from ${order.restaurant.name}`}
                onClick={() => onAgain(`Order ${dishes} from ${order.restaurant.name} again`)}
                className="btn shrink-0 border-[1.5px] border-leaf-soft hover:bg-white/10"
              >
                Order again
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
