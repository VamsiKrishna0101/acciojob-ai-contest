import { rateLimit } from "express-rate-limit";

const limiter = (minutes: number, limit: number) =>
  rateLimit({
    windowMs: minutes * 60_000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: { code: "RATE_LIMITED", message: "Too many requests. Try again later." } },
  });

/** Slows down password guessing. Counted per IP address. */
export const credentialsLimit = limiter(15, 30);

/** Public endpoint that creates users. Loose enough for automated tests. */
export const evalTokenLimit = limiter(1, 120);
