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
    <span className={`inline-flex rounded-full px-3 py-1 text-sm font-bold whitespace-nowrap ${colours}`}>{label}</span>
  );
}

/** The steps of an order from left to right. Black, so it works on the colour of every dish. */
export function OrderTracker({ order }: { order: Order }) {
  if (order.status === "CANCELLED") return <StatusBadge status="CANCELLED" />;
  const current = STEPS.findIndex((step) => step.status === order.status);
  return (
    <ol aria-label="Order progress" className="grid grid-cols-5 gap-1 lg:gap-1.5">
      {STEPS.map(({ status, label }, index) => {
        const at = order.history.find((event) => event.status === status)?.at;
        return (
          <li key={status} aria-current={index === current ? "step" : undefined}>
            <span aria-hidden className="block h-2.5 overflow-hidden bg-black/15 lg:h-3.5">
              <span
                className={`block h-full bg-black transition-[width] duration-700 ease-out ${index <= current ? "w-full" : "w-0"}`}
              />
            </span>
            <span
              className={`mt-1.5 block text-[0.8125rem] leading-tight lg:mt-2 lg:text-base ${index <= current ? "font-bold" : "font-medium"}`}
            >
              {label}
            </span>
            {at && <span className="block text-sm">{time(at)}</span>}
          </li>
        );
      })}
    </ol>
  );
}
