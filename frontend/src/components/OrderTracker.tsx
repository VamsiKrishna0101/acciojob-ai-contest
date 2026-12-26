import { Check, X } from "lucide-react";
import type { Order, OrderStatus } from "@/lib/types";

const STEPS: { status: OrderStatus; label: string }[] = [
  { status: "PLACED", label: "Placed" },
  { status: "ACCEPTED", label: "Accepted" },
  { status: "PREPARING", label: "Cooking" },
  { status: "OUT_FOR_DELIVERY", label: "On the way" },
  { status: "DELIVERED", label: "Delivered" },
];

/** What Genie says in the chat when an order moves on. */
export const STATUS_NEWS: Partial<Record<OrderStatus, string>> = {
  ACCEPTED: "The restaurant accepted your order.",
  PREPARING: "Your food is being cooked.",
  OUT_FOR_DELIVERY: "Your order is out for delivery.",
  DELIVERED: "Your order was delivered. Enjoy your meal!",
};

const time = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

export function OrderTracker({ order }: { order: Order }) {
  if (order.status === "CANCELLED") {
    return (
      <p className="flex items-center gap-2 text-mirchi">
        <X size={18} aria-hidden /> Cancelled
      </p>
    );
  }
  const current = STEPS.findIndex((step) => step.status === order.status);
  return (
    <ol aria-label="Order progress" className="flex">
      {STEPS.map(({ status, label }, index) => {
        const done = index <= current;
        const at = order.history.find((event) => event.status === status)?.at;
        return (
          <li key={status} aria-current={index === current ? "step" : undefined} className="relative flex-1 text-center">
            {index > 0 && (
              <span
                aria-hidden
                className={`absolute top-3 right-1/2 h-1 w-full -translate-y-1/2 transition-colors duration-500 ${done ? "bg-leaf" : "bg-steel-line"}`}
              />
            )}
            <span
              className={`relative z-10 mx-auto flex size-6 items-center justify-center rounded-full transition-colors duration-500 ${done ? "bg-leaf text-white" : "bg-steel-line"} ${index === current ? "ring-4 ring-haldi" : ""}`}
            >
              {done && <Check size={14} aria-hidden strokeWidth={3} />}
            </span>
            <span className={`mt-2 block text-[0.82rem] leading-tight ${done ? "font-semibold" : "text-kokum-soft"}`}>
              {label}
            </span>
            {at && <span className="block text-xs text-kokum-soft">{time(at)}</span>}
          </li>
        );
      })}
    </ol>
  );
}
