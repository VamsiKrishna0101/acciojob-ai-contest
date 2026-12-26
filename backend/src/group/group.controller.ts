import type { Request, Response } from "express";
import { streamEvents } from "../events/events.controller.js";
import { currentUserId } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import * as groupService from "./group.service.js";
import { guestItemSchema } from "./group.types.js";

const code = (req: Request) => String(req.params.code);

export async function share(req: Request, res: Response) {
  res.json(await groupService.shareCart(currentUserId(req)));
}

export async function view(req: Request, res: Response) {
  res.json(await groupService.viewGroup(code(req)));
}

export async function addItem(req: Request, res: Response) {
  res.json(await groupService.addGuestItem(code(req), validate(guestItemSchema, req.body)));
}

/** Guests only hear that the cart changed, never about the host's orders. */
export async function events(req: Request, res: Response) {
  streamEvents(await groupService.findHostId(code(req)), res, (event) => event.type === "cart");
}
