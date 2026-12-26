import { rateLimit, type Options } from "express-rate-limit";

const limiter = (minutes: number, limit: number, options: Partial<Options> = {}) =>
  rateLimit({
    windowMs: minutes * 60_000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: { code: "RATE_LIMITED", message: "Too many requests. Try again in a minute." } },
    ...options,
  });

/** Slows down password guessing. Counted per IP address. */
export const credentialsLimit = limiter(15, 30);

/** Public endpoint that creates users. Loose enough for automated tests. */
export const evalTokenLimit = limiter(1, 120);

/** Group links work without an account. */
export const guestLimit = limiter(1, 120);

/** Each message costs LLM tokens. Counted per user, so it must run after requireUser. */
export const chatLimit = limiter(1, 20, { keyGenerator: (req) => req.userId! });
