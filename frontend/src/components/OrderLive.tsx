import type { Order, OrderStatus } from "@/lib/types";
import { DishPhoto } from "./DishPhoto";
import { OrderTimeline, OrderTracker } from "./OrderTracker";

const TITLES: Record<OrderStatus, string> = {
  PLACED: "Order placed",
  ACCEPTED: "Order accepted",
  PREPARING: "Your food is cooking",
  OUT_FOR_DELIVERY: "On its way to you",
  DELIVERED: "Delivered. Enjoy!",
  CANCELLED: "Order cancelled",
};

/** An order while it happens. The server pushes each step, nobody has to reload. */
export function OrderLive({ order, disabled, onCancel }: { order: Order; disabled: boolean; onCancel: () => void }) {
  const isOver = order.status === "DELIVERED" || order.status === "CANCELLED";
  const dishes = order.items.map((line) => `${line.quantity} × ${line.name}`).join(", ");
  return (
    <section
      aria-label="Live order"
      className="lg:pt-6 xl:grid xl:grid-cols-[1fr_18rem] xl:gap-10 min-[90rem]:grid-cols-[1fr_24rem] 2xl:grid-cols-[1fr_27rem] 2xl:gap-14"
    >
      <div>
        <h1 className="display text-[1.875rem] lg:text-[2.75rem] 2xl:text-[3.25rem]">{TITLES[order.status]}</h1>
        <p className="mt-1 line-clamp-2 text-muted lg:mt-3 lg:text-lg">
          {dishes} from {order.restaurant.name}
          {!isOver && `, about ${order.etaMinutes} min`}
        </p>
        {order.status !== "CANCELLED" && (
          <>
            <div className="mt-5 lg:hidden">
              <OrderTracker order={order} />
            </div>
            <div className="mt-9 max-lg:hidden">
              <OrderTimeline order={order} />
            </div>
          </>
        )}
        {order.canCancel && (
          <button className="btn btn-plain mt-4" disabled={disabled} onClick={onCancel}>
            Cancel order
          </button>
        )}
      </div>
      <DishPhoto
        name={order.items[0]!.name}
        sizes="432px"
        className="aspect-square w-full self-start rounded-2xl max-xl:hidden"
      />
    </section>
  );
}
