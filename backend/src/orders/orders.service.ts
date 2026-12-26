import { z } from "zod";
import * as cartRepository from "../cart/cart.repository.js";
import { assertAllowed, budgetWarnings, loadCartState, resetCart, toLines } from "../cart/cart.service.js";
import type { CartState } from "../cart/cart.types.js";
import { db, type DbClient } from "../db/client.js";
import { publish } from "../events/events.js";
import * as groupRepository from "../group/group.repository.js";
import { AppError } from "../middleware/errors.js";
import { HIGH_VALUE_LIMIT } from "../policy/policy.service.js";
import { getProfile } from "../profile/profile.service.js";
import { advanceDueOrders, nextStepAfter } from "./order.simulator.js";
import * as ordersRepository from "./orders.repository.js";
import { CANCELLABLE, type OrderPreview, type OrderSummary, type OrderView } from "./orders.types.js";

const CONFIRMATION_MINUTES = 10;
const HISTORY_LIMIT = 20;
const FAVOURITES_LIMIT = 5;

/** Checks the cart and returns a confirmation id for exactly what is in it now. */
export async function previewOrder(userId: string): Promise<OrderPreview> {
  return db.transaction(async (tx) => {
    const cart = await cartRepository.lockCart(userId, tx);
    const state = await loadCartState(userId, cart, tx);
    if (!state) throw new AppError(422, "EMPTY_CART", "The cart is empty.");
    assertAllowed(state.decision.violations);
    return savePreview(userId, state, 1, tx);
  });
}

/**
 * The only way to create an order. The confirmation id must belong to this user,
 * be unused and unexpired, and the cart must still be what the preview showed.
 */
export async function placeOrder(userId: string, confirmationId: string): Promise<OrderView> {
  const result = await db.transaction(async (tx) => {
    // Locking the cart first makes a second, simultaneous call wait here.
    const cart = await cartRepository.lockCart(userId, tx);
    const preview = isUuid(confirmationId)
      ? await ordersRepository.lockPreview(confirmationId, userId, tx)
      : undefined;
    if (!preview) {
      throw new AppError(422, "INVALID_CONFIRMATION", "Unknown confirmation id. Preview the order first.");
    }
    if (preview.consumedAt) {
      throw new AppError(409, "CONFIRMATION_USED", "This confirmation id was already used.");
    }
    if (preview.expiresAt <= new Date()) {
      throw new AppError(422, "CONFIRMATION_EXPIRED", "This confirmation expired. Preview the order again.");
    }

    const state = await loadCartState(userId, cart, tx);
    if (!state || state.hash !== preview.cartHash) {
      throw new AppError(409, "CART_CHANGED", "The cart, a price or the address changed. Preview the order again.");
    }
    // Again, because the profile or the restaurant may have changed since the preview.
    assertAllowed(state.decision.violations);

    await ordersRepository.consumePreview(preview.id, tx);
    if (state.decision.needsSecondConfirmation && preview.step === 1) {
      return { secondPreview: await savePreview(userId, state, 2, tx) };
    }

    const orderId = await ordersRepository.createOrder(
      {
        userId,
        restaurantId: state.restaurant.id,
        previewId: preview.id,
        total: state.decision.total,
        etaMinutes: state.etaMinutes,
        deliveryAddress: state.address,
        nextStatusAt: nextStepAfter(new Date()),
      },
      state.items.map(({ dish, quantity }) => ({
        dishId: dish.id,
        name: dish.name,
        unitPrice: dish.price,
        quantity,
      })),
      tx,
    );
    await resetCart(cart.id, tx);
    await groupRepository.closeLinks(userId, tx);
    return { orderId };
  });

  // Thrown outside the transaction, so the new confirmation id is saved.
  if (result.secondPreview) {
    throw new AppError(
      409,
      "SECOND_CONFIRMATION_REQUIRED",
      `Not ordered yet: ₹${result.secondPreview.total} is above ₹${HIGH_VALUE_LIMIT}. Ask the user to confirm again, then use the new confirmation id.`,
      result.secondPreview,
    );
  }
  publish(userId, { type: "cart" });
  publish(userId, { type: "order", orderId: result.orderId, status: "PLACED" });
  return getOrder(userId, result.orderId);
}

/** Without an id, returns the latest order. */
export async function getOrder(userId: string, orderId?: string): Promise<OrderView> {
  await advanceDueOrders();
  const [order] =
    orderId && !isUuid(orderId) ? [] : await ordersRepository.findOrders(userId, { id: orderId, limit: 1 });
  if (!order) throw new AppError(404, "ORDER_NOT_FOUND", "Order not found.");
  return toOrderView(order);
}

export async function listOrders(userId: string): Promise<OrderView[]> {
  await advanceDueOrders();
  return (await ordersRepository.findOrders(userId, { limit: HISTORY_LIMIT })).map(toOrderView);
}

export async function cancelOrder(userId: string, orderId: string): Promise<OrderView> {
  const order = await getOrder(userId, orderId); // Also checks that it is this user's order.
  const cancelled = await db.transaction(async (tx) => {
    const done = await ordersRepository.cancelOrder(order.id, userId, CANCELLABLE, tx);
    if (done) await ordersRepository.addEvent(order.id, "CANCELLED", new Date(), tx);
    return done;
  });
  if (!cancelled) {
    const { status } = await getOrder(userId, orderId);
    throw new AppError(409, "CANNOT_CANCEL", `An order that is ${status} can no longer be cancelled.`);
  }
  publish(userId, { type: "order", orderId: order.id, status: "CANCELLED" });
  return getOrder(userId, orderId);
}

/** Preference memory: what this user usually orders. */
export async function getFavourites(userId: string) {
  return ordersRepository.findFavourites(userId, FAVOURITES_LIMIT);
}

const isUuid = (text: string) => z.guid().safeParse(text).success;

async function savePreview(userId: string, state: CartState, step: 1 | 2, tx: DbClient): Promise<OrderPreview> {
  const { budget } = await getProfile(userId, tx);
  const summary: OrderSummary = {
    restaurant: { id: state.restaurant.id, name: state.restaurant.name },
    items: toLines(state.items),
    total: state.decision.total,
    etaMinutes: state.etaMinutes,
    address: state.address,
  };
  const preview = await ordersRepository.createPreview(
    {
      userId,
      cartHash: state.hash,
      snapshot: summary,
      total: summary.total,
      etaMinutes: summary.etaMinutes,
      step,
      expiresAt: new Date(Date.now() + CONFIRMATION_MINUTES * 60_000),
    },
    tx,
  );
  return {
    ...summary,
    confirmationId: preview.id,
    expiresAt: preview.expiresAt,
    warnings: budgetWarnings(state, budget),
    needsSecondConfirmation: state.decision.needsSecondConfirmation && step === 1,
  };
}

function toOrderView(
  { order, restaurantName, items, events }: Awaited<ReturnType<typeof ordersRepository.findOrders>>[number],
): OrderView {
  return {
    id: order.id,
    status: order.status,
    canCancel: CANCELLABLE.includes(order.status),
    restaurant: { id: order.restaurantId, name: restaurantName },
    items: items.map(({ dishId, name, quantity, unitPrice }) => ({
      dishId,
      name,
      quantity,
      unitPrice,
      lineTotal: unitPrice * quantity,
    })),
    total: order.total,
    etaMinutes: order.etaMinutes,
    address: order.deliveryAddress,
    placedAt: order.createdAt,
    history: events.map(({ status, createdAt }) => ({ status, at: createdAt })),
  };
}
