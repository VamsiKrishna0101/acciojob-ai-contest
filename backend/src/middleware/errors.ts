import type { ErrorRequestHandler, RequestHandler } from "express";

/** Throw this from a service for an expected failure the client should see. */
export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ error: { code: "NOT_FOUND", message: "Route not found." } });
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error);

  if (error instanceof AppError) {
    const { status, code, message, details } = error;
    res.status(status).json({ error: { code, message, details } });
    return;
  }
  // express.json() errors, such as malformed JSON or a body that is too large.
  if (error?.expose === true && error.status >= 400 && error.status < 500) {
    res
      .status(error.status)
      .json({ error: { code: "BAD_REQUEST", message: "The request body could not be read." } });
    return;
  }

  // Unexpected: log the details, but never send them to the client.
  console.error(error);
  res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Something went wrong." } });
};
