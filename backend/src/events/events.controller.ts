import type { Request, Response } from "express";
import { currentUserId } from "../middleware/auth.js";
import { subscribe, type AppEvent } from "./events.js";

const HEARTBEAT_MS = 20_000;

export function stream(req: Request, res: Response) {
  streamEvents(currentUserId(req), res);
}

/** Server-Sent Events: a response that stays open and sends one line per event. */
export function streamEvents(userId: string, res: Response, include = (_event: AppEvent) => true) {
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache, no-transform",
    "X-Accel-Buffering": "no",
  });
  res.write("retry: 3000\n\n");

  const unsubscribe = subscribe(userId, (event) => {
    if (include(event)) res.write(`data: ${JSON.stringify(event)}\n\n`);
  });
  // Keeps proxies from closing a quiet connection.
  const heartbeat = setInterval(() => res.write(": ping\n\n"), HEARTBEAT_MS);
  res.on("close", () => {
    clearInterval(heartbeat);
    unsubscribe();
  });
}
