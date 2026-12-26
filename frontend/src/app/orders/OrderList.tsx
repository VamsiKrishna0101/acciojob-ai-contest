"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DishArt } from "@/components/DishArt";
import { OrderTracker } from "@/components/OrderTracker";
import { api, errorText, rupees } from "@/lib/api";
import { leaveForGenie } from "@/lib/handoff";
import type { Order } from "@/lib/types";
import { useTicket } from "@/lib/useTicket";

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
const PLATES = 3;

export function OrderList() {
  const router = useRouter();
  const { orders, ready, refresh } = useTicket();

  function again(order: Order) {
    const dishes = order.items.map((line) => `${line.quantity} ${line.name}`).join(" and ");
    leaveForGenie(`Order ${dishes} from ${order.restaurant.name} again`);
    router.push("/");
  }

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-7 sm:px-6">
      <h1 className="text-5xl">Your orders</h1>
      {!ready && (
        <p role="status" className="mt-4">
          Finding your orders
        </p>
      )}
      {ready && orders.length === 0 && (
        <div className="mt-4">
          <p>You have not ordered anything yet. Your orders show up here, with live progress.</p>
          <Link href="/restaurants" className="btn btn-main mt-4">
            See what’s cooking
          </Link>
        </div>
      )}
      <ul className="mt-6 space-y-5">
        {orders.map((order) => (
          <OrderRow key={order.id} order={order} onAgain={() => again(order)} onChange={refresh} />
        ))}
      </ul>
    </main>
  );
}

function OrderRow({ order, onAgain, onChange }: { order: Order; onAgain: () => void; onChange: () => Promise<void> }) {
  const [state, setState] = useState<"idle" | "asking" | "cancelling">("idle");
  const [error, setError] = useState("");
  const isOver = order.status === "DELIVERED" || order.status === "CANCELLED";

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
    <li className="rounded-lg border-[1.5px] border-steel-line bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <span className="flex">
          {order.items.slice(0, PLATES).map((line, index) => (
            <DishArt
              key={line.dishId}
              name={line.name}
              className={`size-18 rounded-full bg-white ${index > 0 ? "-ml-7" : ""}`}
            />
          ))}
        </span>
        <div className="min-w-48 flex-1">
          <div className="flex items-baseline justify-between gap-4 text-2xl">
            <h2>{order.restaurant.name}</h2>
            <span className="font-sign font-semibold tabular-nums">{rupees(order.total)}</span>
          </div>
          <p className="leading-snug">{order.items.map((line) => `${line.quantity} × ${line.name}`).join(", ")}</p>
          <p className="text-[0.95rem] text-kokum-soft">
            {when(order.placedAt)}
            {order.status === "DELIVERED" && ", delivered"}
            {order.status === "CANCELLED" && <span className="text-mirchi">, cancelled</span>}
          </p>
        </div>
        {isOver && (
          <button className="btn btn-plain" aria-label={`Order again from ${order.restaurant.name}`} onClick={onAgain}>
            Order again
          </button>
        )}
      </div>

      {!isOver && (
        <div className="mt-5">
          <OrderTracker order={order} />
        </div>
      )}
      {order.canCancel && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {state === "idle" ? (
            <button className="btn btn-plain" onClick={() => setState("asking")}>
              Cancel order
            </button>
          ) : (
            <>
              <button className="btn bg-mirchi text-white" disabled={state === "cancelling"} onClick={cancel}>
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
        <p role="alert" className="mt-3 text-mirchi">
          {error}
        </p>
      )}
    </li>
  );
}
