import { z } from "zod";
import type { CartView } from "../cart/cart.types.js";
import type { orderStatusEnum } from "../db/schema.js";

export type OrderStatus = (typeof orderStatusEnum.enumValues)[number];

/** The lifecycle. Finished orders have no next status. */
export const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  PLACED: "ACCEPTED",
  ACCEPTED: "PREPARING",
  PREPARING: "OUT_FOR_DELIVERY",
  OUT_FOR_DELIVERY: "DELIVERED",
};

/** Once the kitchen starts cooking, it is too late to cancel. */
export const CANCELLABLE: OrderStatus[] = ["PLACED", "ACCEPTED"];

export const placeOrderSchema = z.object({ confirmationId: z.string().max(100) });

export interface OrderSummary {
  restaurant: { id: string; name: string };
  items: CartView["items"];
  total: number;
  etaMinutes: number;
  address: string;
}

export interface OrderPreview extends OrderSummary {
  confirmationId: string;
  expiresAt: Date;
  warnings: string[];
  needsSecondConfirmation: boolean;
}

export interface OrderView extends OrderSummary {
  id: string;
  status: OrderStatus;
  canCancel: boolean;
  placedAt: Date;
  history: { status: OrderStatus; at: Date }[];
}
