import { ipKeyGenerator, rateLimit, type Options } from "express-rate-limit";

const limiter = (minutes: number, limit: number, options: Partial<Options> = {}) =>
  rateLimit({
    windowMs: minutes * 60_000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: { code: "RATE_LIMITED", message: "Too many requests. Try again in a minute." } },
    ...options,
  });

// Visitors of the web app all reach us from its server's IP address, so the limits
// below count something more specific than the IP where they can.

/** Slows down password guessing. Counted per account and IP address. */
export const credentialsLimit = limiter(15, 30, {
  keyGenerator: (req) => `${ipKeyGenerator(req.ip ?? "")} ${String(req.body?.email).toLowerCase()}`,
});

/** Public endpoint that creates users. Loose enough for automated tests. */
export const evalTokenLimit = limiter(1, 120);

/** Group links work without an account. Counted per link. */
export const guestLimit = limiter(1, 240, { keyGenerator: (req) => String(req.params.code) });

/** Speech costs money too. A turn is one to listen and one to speak. Counted per user. */
export const voiceLimit = limiter(1, 40, { keyGenerator: (req) => req.userId! });

/** The words that appear while somebody speaks. Without them the sentence is still heard, so they get what is left of Sarvam's own limit. */
export const previewLimit = limiter(1, 15, { keyGenerator: (req) => req.userId! });

/** Each message costs LLM tokens. Counted per user, so it must run after requireUser. */
export const chatLimit = limiter(1, 20, { keyGenerator: (req) => req.userId! });
