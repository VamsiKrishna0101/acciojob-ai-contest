"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DishPhoto } from "@/components/DishPhoto";
import { OrderTracker, StatusBadge } from "@/components/OrderTracker";
import { api, errorText, rupees } from "@/lib/api";
import { leaveForGenie } from "@/lib/handoff";
import type { Order } from "@/lib/types";
import { useCart } from "@/lib/useCart";

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
const isOver = (order: Order) => order.status === "DELIVERED" || order.status === "CANCELLED";
const dishesOf = (order: Order) => order.items.map((line) => `${line.quantity} × ${line.name}`).join(", ");

export function OrderList() {
  const router = useRouter();
  const { orders, ready, refresh } = useCart();
  const active = orders.filter((order) => !isOver(order));
  const past = orders.filter(isOver);

  function again(order: Order) {
    const dishes = order.items.map((line) => `${line.quantity} ${line.name}`).join(" and ");
    leaveForGenie(`Order ${dishes} from ${order.restaurant.name} again`);
    router.push("/");
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-7 sm:px-8">
      <h1 className="display text-[2.25rem] sm:text-[2.75rem]">Your orders</h1>
      {!ready && (
        <>
          <p role="status" className="sr-only">
            Finding your orders
          </p>
          <div className="skeleton mt-6 h-44" />
          <div className="skeleton mt-6 h-64" />
        </>
      )}
      {ready && orders.length === 0 && (
        <div className="mt-6 rounded-2xl bg-page px-6 py-12 text-center">
          <p className="text-lg font-semibold">No orders yet</p>
          <p className="mt-1 text-muted">They show up here, with live progress.</p>
          <Link href="/restaurants" className="btn btn-main mt-5">
            See what is open
          </Link>
        </div>
      )}

      {active.length > 0 && (
        <ul className="mt-6 space-y-5">
          {active.map((order) => (
            <ActiveOrder key={order.id} order={order} onChange={refresh} />
          ))}
        </ul>
      )}

      {past.length > 0 && (
        <section className="mt-10 first-of-type:mt-6">
          <h2 className="display text-[1.625rem]">Earlier</h2>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {past.map((order) => (
              <li key={order.id} className="flex flex-wrap items-center gap-x-5 gap-y-3 py-4 md:flex-nowrap">
                <DishPhoto name={order.items[0]!.name} sizes="64px" className="size-16 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <h3 className="text-base">{order.restaurant.name}</h3>
                  <p className="text-muted md:truncate">{dishesOf(order)}</p>
                  <p className="text-[0.8125rem] text-muted">{when(order.placedAt)}</p>
                </div>
                <div className="flex w-full items-center justify-between gap-6 md:w-auto">
                  <span className="md:w-24">
                    <StatusBadge status={order.status} />
                  </span>
                  <span className="font-semibold md:w-16 md:text-right">{rupees(order.total)}</span>
                  <button
                    className="btn btn-plain min-h-10 px-4"
                    aria-label={`Order again from ${order.restaurant.name}`}
                    onClick={() => again(order)}
                  >
                    Order again
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

function ActiveOrder({ order, onChange }: { order: Order; onChange: () => Promise<void> }) {
  const [state, setState] = useState<"idle" | "asking" | "cancelling">("idle");
  const [error, setError] = useState("");

  async function cancel() {
    setState("cancelling");
    setError("");
    try {
      await api(`/orders/${order.id}/cancel`, { method: "POST" });
    } catch (cause) {
      setError(errorText(cause)); // Usually: the kitchen has just started cooking.
    }
    await onChange();
    setState("idle");
  }

  return (
    <li className="rounded-2xl border border-line p-5 sm:p-6">
      <div className="flex items-start gap-4">
        <DishPhoto name={order.items[0]!.name} sizes="80px" className="size-20 rounded-xl" />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="display text-[1.625rem]">{order.restaurant.name}</h2>
            <span className="text-lg font-semibold">{rupees(order.total)}</span>
          </div>
          <p className="mt-0.5">{dishesOf(order)}</p>
          <p className="text-muted">
            About {order.etaMinutes} min to {order.address}
          </p>
        </div>
      </div>
      <div className="mt-6">
        <OrderTracker order={order} />
      </div>
      {order.canCancel && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {state === "idle" ? (
            <button className="btn btn-plain" onClick={() => setState("asking")}>
              Cancel order
            </button>
          ) : (
            <>
              <button className="btn bg-bad text-white" disabled={state === "cancelling"} onClick={cancel}>
                Yes, cancel it
              </button>
              <button className="btn btn-plain" disabled={state === "cancelling"} onClick={() => setState("idle")}>
                Keep the order
              </button>
            </>
          )}
        </div>
      )}
      {error && (
        <p role="alert" className="mt-4 text-bad">
          {error}
        </p>
      )}
    </li>
  );
}
