import type { Request, Response } from "express";
import { currentUserId } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import * as cartService from "./cart.service.js";
import { addItemSchema, setItemSchema } from "./cart.types.js";

export async function view(req: Request, res: Response) {
  res.json(await cartService.viewCart(currentUserId(req)));
}

export async function addItem(req: Request, res: Response) {
  const input = validate(addItemSchema, req.body);
  res.json(await cartService.changeItem(currentUserId(req), { ...input, mode: "add" }));
}

export async function setItem(req: Request, res: Response) {
  const input = validate(setItemSchema, req.body);
  const dishId = String(req.params.dishId);
  res.json(await cartService.changeItem(currentUserId(req), { ...input, dishId, mode: "set" }));
}

export async function clear(req: Request, res: Response) {
  res.json(await cartService.clearCart(currentUserId(req)));
}
