import type { Request, RequestHandler } from "express";
import * as authService from "../auth/auth.service.js";
import { AppError } from "./errors.js";

declare global {
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

/** Requires a valid "Authorization: Bearer <token>" header. */
export const requireUser: RequestHandler = async (req, res, next) => {
  const token = bearerToken(req);
  const userId = token && (await authService.findUserIdByToken(token));
  if (!userId) {
    res.set("WWW-Authenticate", "Bearer");
    throw new AppError(401, "UNAUTHORIZED", "A valid bearer token is required.");
  }
  req.userId = userId;
  next();
};

export function bearerToken(req: Request): string | undefined {
  return req.headers.authorization?.match(/^Bearer (\S+)$/i)?.[1];
}

/**
 * The logged-in user. Controllers must use this, and never a user id from the
 * body or URL, so nobody can act for someone else.
 */
export function currentUserId(req: Request): string {
  if (!req.userId) throw new Error("currentUserId needs the requireUser middleware.");
  return req.userId;
}
