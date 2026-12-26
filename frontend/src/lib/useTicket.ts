"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "./api";
import type { Cart, Order } from "./types";
import { useLive, type LiveEvent } from "./useLive";

const EMPTY_CART: Cart = {
  restaurant: null,
  items: [],
  total: 0,
  etaMinutes: null,
  avoidAllergens: [],
  maxTotal: null,
  problems: [],
  warnings: [],
  needsSecondConfirmation: false,
};

export type TicketState = ReturnType<typeof useTicket>;

/** The cart and the orders, kept up to date wherever they are changed. */
export function useTicket(start?: { cart: Cart; orders: Order[] }, onEvent?: (event: LiveEvent) => void) {
  const [cart, setCart] = useState(start?.cart ?? EMPTY_CART);
  const [orders, setOrders] = useState(start?.orders ?? []);
  const [ready, setReady] = useState(Boolean(start));

  const refresh = useCallback(async () => {
    // A failed refresh is not worth an error: the next event brings another.
    const [nextCart, nextOrders] = await Promise.all([
      api<Cart>("/cart").catch(() => null),
      api<Order[]>("/orders").catch(() => null),
    ]);
    if (nextCart) setCart(nextCart);
    if (nextOrders) setOrders(nextOrders);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) void refresh();
  }, [ready, refresh]);
  useLive(
    "/api/events",
    (event) => {
      void refresh();
      onEvent?.(event);
    },
    refresh,
  );

  return { cart, setCart, orders, refresh, ready };
}
