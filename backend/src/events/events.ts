import { EventEmitter } from "node:events";
import type { OrderStatus } from "../orders/orders.types.js";

// Live updates inside this process. Events only say what changed; the client then
// loads the current state, so a missed event can never leave wrong data on screen.
// With several server instances, replace this with Postgres LISTEN/NOTIFY or Redis.

export type AppEvent =
  | { type: "cart" }
  | { type: "app" }
  | { type: "order"; orderId: string; status: OrderStatus };

const emitter = new EventEmitter();
emitter.setMaxListeners(0); // One listener per open browser tab.

export function publish(userId: string, event: AppEvent) {
  emitter.emit(userId, event);
}

/** Returns a function that stops listening. */
export function subscribe(userId: string, listener: (event: AppEvent) => void): () => void {
  emitter.on(userId, listener);
  return () => emitter.off(userId, listener);
}
