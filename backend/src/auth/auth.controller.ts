import type { Request, Response } from "express";
import { z } from "zod";
import { bearerToken, currentUserId } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import * as authService from "./auth.service.js";
import { evalProfileSchema, loginSchema, mcpTokenSchema, signupSchema } from "./auth.types.js";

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
  const { app } = validate(mcpTokenSchema, req.body);
  res.status(201).json({ token: await authService.createMcpToken(currentUserId(req), app) });
}

export async function listApps(req: Request, res: Response) {
  res.json({ apps: await authService.listApps(currentUserId(req)) });
}

export async function disconnectApp(req: Request, res: Response) {
  await authService.disconnectApp(currentUserId(req), validate(z.uuid(), req.params.id));
  res.status(204).end();
}

export async function createEvalToken(req: Request, res: Response) {
  res.json({ token: await authService.createEvalToken(validate(evalProfileSchema, req.body)) });
}
