import { createHash } from "node:crypto";
import * as catalogRepository from "../catalog/catalog.repository.js";
import { etaMinutes } from "../catalog/eta.js";
import { db, type DbClient } from "../db/client.js";
import { publish } from "../events/events.js";
import { AppError } from "../middleware/errors.js";
import { checkCart, rupees } from "../policy/policy.service.js";
import type { Violation } from "../policy/policy.types.js";
import { getProfile } from "../profile/profile.service.js";
import * as cartRepository from "./cart.repository.js";
import { MAX_QUANTITY, type CartChange, type CartLimits, type CartState, type CartView } from "./cart.types.js";

type Cart = Awaited<ReturnType<typeof cartRepository.lockCart>>;

export async function viewCart(userId: string): Promise<CartView> {
  const cart = await cartRepository.findCart(userId);
  if (!cart) return toView(null, null, null);
  return buildView(userId, cart, db);
}

/** Adds a dish or changes its quantity. If any guardrail fails, nothing is added. */
export async function changeItem(userId: string, change: CartChange): Promise<CartView> {
  // Saved first and separately: if this dish is refused, "no peanuts" must still
  // apply to the next one.
  await saveLimits(userId, change);

  const view = await db.transaction(async (tx) => {
    const cart = await cartRepository.lockCart(userId, tx);
    const items = await cartRepository.findItems(cart.id, tx);
    const current = items.find((item) => item.dishId === change.dishId)?.quantity ?? 0;
    const quantity = change.mode === "add" ? current + change.quantity : change.quantity;

    if (quantity === 0 && current === 0) {
      throw new AppError(404, "NOT_IN_CART", `${change.dishId} is not in the cart.`);
    }
    if (quantity > MAX_QUANTITY) {
      throw new AppError(422, "QUANTITY_TOO_HIGH", `At most ${MAX_QUANTITY} of one dish per order.`);
    }
    const dish = await catalogRepository.findDish(change.dishId, tx);
    if (!dish) throw new AppError(404, "DISH_NOT_FOUND", `There is no dish ${change.dishId}.`);

    if (items.length > 0 && cart.restaurantId !== dish.restaurantId) {
      if (!change.replaceCart) {
        throw new AppError(
          409,
          "DIFFERENT_RESTAURANT",
          "The cart has dishes from another restaurant. Ask the user before replacing the cart.",
        );
      }
      await cartRepository.removeAllItems(cart.id, tx);
    }

    await cartRepository.setItem(cart.id, dish.id, quantity, tx);
    const isEmpty = quantity === 0 && items.length === 1;
    const restaurantId = isEmpty ? null : dish.restaurantId;
    await cartRepository.updateCart(cart.id, { restaurantId }, tx);

    // Removing food is always allowed: it may be how the user fixes a problem.
    if (quantity > current) {
      const state = await loadCartState(userId, { ...cart, restaurantId }, tx);
      if (state) assertAllowed(state.decision.violations);
    }
    return buildView(userId, { ...cart, restaurantId }, tx);
  });
  publish(userId, { type: "cart" });
  return view;
}

/** Empties the cart and forgets the limits given in chat. */
export async function clearCart(userId: string): Promise<CartView> {
  await db.transaction(async (tx) => {
    await resetCart((await cartRepository.lockCart(userId, tx)).id, tx);
  });
  publish(userId, { type: "cart" });
  return toView(null, null, null);
}

export async function resetCart(cartId: string, tx: DbClient) {
  await cartRepository.removeAllItems(cartId, tx);
  await cartRepository.updateCart(cartId, { restaurantId: null, avoidAllergens: [], maxTotal: null }, tx);
}

/** Loads the cart with current prices and runs every guardrail. Null if it is empty. */
export async function loadCartState(userId: string, cart: Cart, client: DbClient): Promise<CartState | null> {
  const rows = await cartRepository.findItems(cart.id, client);
  if (rows.length === 0 || !cart.restaurantId) return null;

  const profile = await getProfile(userId, client);
  const restaurant = await catalogRepository.findRestaurant(cart.restaurantId, client);
  const dishes = await catalogRepository.findDishesByIds(rows.map((row) => row.dishId), client);
  if (!restaurant) throw new Error(`Cart ${cart.id} has a missing restaurant.`);

  const dishById = new Map(dishes.map((dish) => [dish.id, dish]));
  const items = rows.map((row) => ({ dish: dishById.get(row.dishId)!, quantity: row.quantity }));
  const decision = checkCart(
    {
      diet: profile.diet,
      allergens: [...profile.allergens, ...cart.avoidAllergens],
      city: profile.city,
      budget: profile.budget,
      maxTotal: cart.maxTotal,
    },
    restaurant,
    items,
  );

  const agreedTo = [
    restaurant.id,
    items.map(({ dish, quantity }) => [dish.id, quantity, dish.price]),
    [profile.city, profile.address, profile.lat, profile.lng],
  ];
  return {
    restaurant,
    items,
    decision,
    etaMinutes: etaMinutes(items.map(({ dish }) => dish.prepMinutes), restaurant, profile),
    address: profile.address,
    hash: createHash("sha256").update(JSON.stringify(agreedTo)).digest("hex"),
  };
}

/** Turns guardrail violations into an error the client or agent can explain. */
export function assertAllowed(violations: Violation[]) {
  const [first] = violations;
  if (!first) return;
  throw new AppError(422, first.code, violations.map((v) => v.message).join(" "), violations);
}

async function saveLimits(userId: string, { avoidAllergens, maxTotal }: CartLimits) {
  if (!avoidAllergens?.length && maxTotal === undefined) return;
  await db.transaction(async (tx) => {
    const cart = await cartRepository.lockCart(userId, tx);
    // Allergens only ever accumulate. Clearing the cart is the way to drop them.
    const merged = [...new Set([...cart.avoidAllergens, ...(avoidAllergens ?? [])])];
    await cartRepository.updateCart(cart.id, { avoidAllergens: merged, maxTotal }, tx);
  });
}

async function buildView(userId: string, cart: Cart, client: DbClient): Promise<CartView> {
  const [state, profile] = [await loadCartState(userId, cart, client), await getProfile(userId, client)];
  return toView(state, cart, profile.budget);
}

function toView(state: CartState | null, cart: Cart | null, budget: number | null): CartView {
  return {
    restaurant: state && { id: state.restaurant.id, name: state.restaurant.name },
    items: toLines(state?.items ?? []),
    total: state?.decision.total ?? 0,
    etaMinutes: state?.etaMinutes ?? null,
    avoidAllergens: cart?.avoidAllergens ?? [],
    maxTotal: cart?.maxTotal ?? null,
    problems: state?.decision.violations ?? [],
    warnings: state ? budgetWarnings(state, budget) : [],
    needsSecondConfirmation: state?.decision.needsSecondConfirmation ?? false,
  };
}

export function toLines(items: CartState["items"]): CartView["items"] {
  return items.map(({ dish, quantity }) => ({
    dishId: dish.id,
    name: dish.name,
    quantity,
    unitPrice: dish.price,
    lineTotal: dish.price * quantity,
  }));
}

export function budgetWarnings({ decision }: CartState, budget: number | null): string[] {
  return decision.overBudget && budget
    ? [`The total ${rupees(decision.total)} is over the user's usual budget of ${rupees(budget)}.`]
    : [];
}
