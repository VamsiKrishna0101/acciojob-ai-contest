import type { Request, Response } from "express";
import { currentUserId } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import * as catalogService from "./catalog.service.js";
import { searchQuerySchema } from "./catalog.types.js";

export async function search(req: Request, res: Response) {
  const filters = validate(searchQuerySchema, req.query);
  res.json(await catalogService.search(currentUserId(req), filters));
}

export async function getMenu(req: Request, res: Response) {
  res.json(await catalogService.getMenu(currentUserId(req), String(req.params.id)));
}
