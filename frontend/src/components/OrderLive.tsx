import type { Order, OrderStatus } from "@/lib/types";
import { OrderTracker } from "./OrderTracker";
import { Showpiece, Stage } from "./Stage";

/** The word on the stage, and the same as a sentence. */
const NOW: Record<OrderStatus, [word: string, title: string]> = {
  PLACED: ["Placed", "Order placed"],
  ACCEPTED: ["Accepted", "Order accepted"],
  PREPARING: ["Cooking", "Your food is cooking"],
  OUT_FOR_DELIVERY: ["On the way", "On its way to you"],
  DELIVERED: ["Enjoy", "Delivered. Enjoy!"],
  CANCELLED: ["Cancelled", "Order cancelled"],
};

/** An order while it happens. The server pushes each step, nobody has to reload. */
export function OrderLive({ order, disabled, onCancel }: { order: Order; disabled: boolean; onCancel: () => void }) {
  const isOver = order.status === "DELIVERED" || order.status === "CANCELLED";
  const [word, title] = NOW[order.status];
  const dishes = order.items.map((line) => `${line.quantity} × ${line.name}`).join(", ");
  return (
    <Stage dish={order.items[0]!.name} label="Live order">
      <Showpiece
        dish={order.items[0]!.name}
        word={word}
        className="h-32 lg:mt-8 lg:h-auto lg:min-h-48 lg:flex-1 xl:mt-12"
      />
      <div className="mt-3 flex items-end justify-between gap-4 lg:mt-5">
        <div className="min-w-0">
          <h1 className="display text-[1.75rem] lg:text-[clamp(2.25rem,4.2vw,4rem)]">{title}</h1>
          <p className="mt-1 line-clamp-4 leading-snug lg:line-clamp-2 font-medium lg:mt-2 lg:text-lg">
            {dishes} from {order.restaurant.name}
            {!isOver && `, about ${order.etaMinutes} min`}
          </p>
        </div>
        {order.canCancel && (
          <button className="btn btn-plain shrink-0" disabled={disabled} onClick={onCancel}>
            Cancel order
          </button>
        )}
      </div>
      {order.status !== "CANCELLED" && (
        <div className="mt-3 pb-1 lg:mt-6">
          <OrderTracker order={order} />
        </div>
      )}
    </Stage>
  );
}
