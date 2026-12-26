"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DishCutout, DishPhoto } from "@/components/DishPhoto";
import { OrderTracker, StatusBadge } from "@/components/OrderTracker";
import { Showpiece } from "@/components/Stage";
import { api, errorText, rupees } from "@/lib/api";
import { leaveForGenie } from "@/lib/handoff";
import { lookOf } from "@/lib/looks";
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
    <main className="mx-auto w-full max-w-[88rem] px-4 pt-3 pb-10 lg:px-10 lg:pt-5">
      <h1 className="display text-[3.25rem] sm:text-[clamp(4rem,8vw,8rem)]">Your orders</h1>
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
        <div className="mt-5 flex flex-col items-center rounded-3xl bg-haldi px-6 pb-10 text-center">
          <Showpiece dish="Veg Hakka Noodles" word="Hungry?" className="h-56 w-full lg:h-80" />
          <p className="mt-2 text-xl font-bold">No orders yet</p>
          <p className="font-medium">They show up here, with live progress.</p>
          <Link href="/restaurants" className="btn btn-main mt-5 min-h-13 px-8 text-lg">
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
          <h2 className="display text-[2.25rem]">Earlier</h2>
          <ul className="mt-3 divide-y divide-line border-t-2 border-black">
            {past.map((order) => (
              <li key={order.id} className="flex flex-wrap items-center gap-x-5 gap-y-3 py-4 md:flex-nowrap">
                <DishPhoto name={order.items[0]!.name} sizes="64px" className="size-18 rounded-2xl" />
                <div className="min-w-0 flex-1">
                  <h3 className="text-lg">{order.restaurant.name}</h3>
                  <p className="text-muted md:truncate">{dishesOf(order)}</p>
                  <p className="text-sm text-muted">{when(order.placedAt)}</p>
                </div>
                <div className="flex w-full items-center justify-between gap-6 md:w-auto">
                  <span className="md:w-24">
                    <StatusBadge status={order.status} />
                  </span>
                  <span className="text-lg font-bold md:w-20 md:text-right">{rupees(order.total)}</span>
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
    <li className="rounded-3xl p-4 sm:p-7" style={{ backgroundColor: lookOf(order.items[0]!.name).colour }}>
      <div className="flex items-center gap-4 sm:gap-8">
        <DishCutout
          name={order.items[0]!.name}
          sizes="224px"
          className="size-24 drop-shadow-[0_0.75rem_0.75rem_rgb(0_0_0/0.3)] sm:h-40 sm:w-56"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="display text-[1.75rem] sm:text-[3.5rem]">{order.restaurant.name}</h2>
            <span className="display text-[1.75rem] sm:text-[3.5rem]">{rupees(order.total)}</span>
          </div>
          <p className="mt-1.5 leading-snug font-semibold sm:text-lg">{dishesOf(order)}</p>
          <p className="leading-snug sm:text-lg">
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
        <p role="alert" className="mt-4 w-fit rounded-xl bg-white px-3.5 py-2 font-semibold text-bad">
          {error}
        </p>
      )}
    </li>
  );
}
