import { db } from "../db/client.js";
import { env } from "../env.js";
import { publish } from "../events/events.js";
import * as ordersRepository from "./orders.repository.js";
import { NEXT_STATUS, type OrderStatus } from "./orders.types.js";

const STEP_MS = env.ORDER_STEP_SECONDS * 1000;
const TICK_MS = 2000;
const BATCH_SIZE = 100;

/** When an order that changed status at `from` should change again. */
export const nextStepAfter = (from: Date) => new Date(from.getTime() + STEP_MS);

/**
 * Moves every due order on. Times are stored in the database, so after a restart
 * or sleep, orders catch up one status at a time with the correct timestamps.
 */
export async function advanceDueOrders(): Promise<void> {
  let moved: number;
  do {
    const changes: { userId: string; orderId: string; status: OrderStatus }[] = [];
    moved = await db.transaction(async (tx) => {
      const due = await ordersRepository.lockDueOrders(BATCH_SIZE, tx);
      for (const { id, userId, status, dueAt } of due) {
        const next = NEXT_STATUS[status];
        if (!next || !dueAt) continue;
        await ordersRepository.updateStatus(id, next, NEXT_STATUS[next] ? nextStepAfter(dueAt) : null, tx);
        await ordersRepository.addEvent(id, next, dueAt, tx);
        changes.push({ userId, orderId: id, status: next });
      }
      return due.length;
    });
    // After the commit, so a client that reloads at once sees the new status.
    for (const { userId, ...change } of changes) publish(userId, { type: "order", ...change });
  } while (moved > 0);
}

export function startSimulator() {
  const tick = async () => {
    try {
      await advanceDueOrders();
    } catch (error) {
      console.error("Order simulator failed, will retry:", error);
    }
    setTimeout(tick, TICK_MS);
  };
  void tick();
}
