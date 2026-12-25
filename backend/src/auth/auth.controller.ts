import type { Request, Response } from "express";
import { bearerToken, currentUserId } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import * as authService from "./auth.service.js";
import { evalProfileSchema, loginSchema, signupSchema } from "./auth.types.js";

export async function signup(req: Request, res: Response) {
  const token = await authService.signup(validate(signupSchema, req.body));
  res.status(201).json({ token });
}

export async function login(req: Request, res: Response) {
  res.json({ token: await authService.login(validate(loginSchema, req.body)) });
}

export async function logout(req: Request, res: Response) {
  await authService.logout(bearerToken(req)!);
  res.status(204).end();
}

export async function createMcpToken(req: Request, res: Response) {
  res.status(201).json({ token: await authService.createMcpToken(currentUserId(req)) });
}

export async function createEvalToken(req: Request, res: Response) {
  res.json({ token: await authService.createEvalToken(validate(evalProfileSchema, req.body)) });
}
