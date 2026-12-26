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

export function StatusBadge({ status }: { status: OrderStatus }) {
  const colours =
    status === "CANCELLED"
      ? "bg-bad-soft text-bad"
      : status === "DELIVERED"
        ? "bg-page text-ink"
        : "bg-good-soft text-good";
  const label = status === "CANCELLED" ? "Cancelled" : STEPS.find((step) => step.status === status)!.label;
  return (
    <span className={`inline-flex rounded-md px-2 py-0.5 text-[0.8125rem] font-semibold whitespace-nowrap ${colours}`}>
      {label}
    </span>
  );
}

/** The steps of an order from left to right. */
export function OrderTracker({ order }: { order: Order }) {
  if (order.status === "CANCELLED") return <StatusBadge status="CANCELLED" />;
  const current = STEPS.findIndex((step) => step.status === order.status);
  return (
    <ol aria-label="Order progress" className="grid grid-cols-5 gap-1.5">
      {STEPS.map(({ status, label }, index) => {
        const at = order.history.find((event) => event.status === status)?.at;
        return (
          <li key={status} aria-current={index === current ? "step" : undefined}>
            <span aria-hidden className="block h-1.5 overflow-hidden rounded-full bg-line">
              <span
                className={`block h-full rounded-full bg-good transition-[width] duration-700 ease-out ${index <= current ? "w-full" : "w-0"}`}
              />
            </span>
            <span
              className={`mt-2 block text-[0.8125rem] leading-tight ${index === current ? "font-semibold" : "text-muted"}`}
            >
              {label}
            </span>
            {at && <span className="block text-xs text-muted">{time(at)}</span>}
          </li>
        );
      })}
    </ol>
  );
}

/** The same steps from top to bottom, for a place with more room. */
export function OrderTimeline({ order }: { order: Order }) {
  const current = STEPS.findIndex((step) => step.status === order.status);
  return (
    <ol aria-label="Order progress">
      {STEPS.map(({ status, label }, index) => {
        const at = order.history.find((event) => event.status === status)?.at;
        const isDone = index <= current;
        return (
          <li
            key={status}
            aria-current={index === current ? "step" : undefined}
            className={`relative flex min-h-13 gap-4 text-lg ${index === current ? "font-semibold" : isDone ? "" : "text-muted"}`}
          >
            {index < STEPS.length - 1 && (
              <span
                aria-hidden
                className={`absolute top-3 -bottom-2 left-[0.4375rem] w-0.5 transition-colors duration-700 ${index < current ? "bg-good" : "bg-line"}`}
              />
            )}
            <span
              aria-hidden
              className={`relative mt-1.5 size-4 shrink-0 rounded-full border-2 transition-colors duration-700 ${isDone ? "border-good bg-good" : "border-edge bg-white"}`}
            />
            <span>
              {label}
              {at && <span className="ml-3 text-[0.875rem] font-normal text-muted">{time(at)}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
