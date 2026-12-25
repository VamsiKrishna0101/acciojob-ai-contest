import type { Request, Response } from "express";
import { currentUserId } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import * as profileService from "./profile.service.js";
import { profileSchema } from "./profile.types.js";

export async function get(req: Request, res: Response) {
  res.json(await profileService.getProfile(currentUserId(req)));
}

export async function update(req: Request, res: Response) {
  const profile = validate(profileSchema, req.body);
  res.json(await profileService.updateProfile(currentUserId(req), profile));
}
