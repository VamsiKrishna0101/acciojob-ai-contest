import type { Request, Response } from "express";
import { currentUserId } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import * as ordersService from "./orders.service.js";
import { placeOrderSchema } from "./orders.types.js";

export async function preview(req: Request, res: Response) {
  res.json(await ordersService.previewOrder(currentUserId(req)));
}

export async function place(req: Request, res: Response) {
  const { confirmationId } = validate(placeOrderSchema, req.body);
  res.status(201).json(await ordersService.placeOrder(currentUserId(req), confirmationId));
}

export async function list(req: Request, res: Response) {
  res.json(await ordersService.listOrders(currentUserId(req)));
}

export async function get(req: Request, res: Response) {
  res.json(await ordersService.getOrder(currentUserId(req), String(req.params.id)));
}

export async function cancel(req: Request, res: Response) {
  res.json(await ordersService.cancelOrder(currentUserId(req), String(req.params.id)));
}
