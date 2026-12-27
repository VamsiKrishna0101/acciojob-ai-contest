"use client";

import { useEffect, useRef } from "react";

export type LiveEvent = { type: "cart" } | { type: "app" } | { type: "order"; orderId: string; status: string };

/**
 * Listens for changes made anywhere: in this chat, by a friend with the group link,
 * or from Claude or Cursor. The browser reconnects by itself, and `onConnect` runs
 * each time so nothing that happened while offline is missed.
 */
export function useLive(url: string, onEvent: (event: LiveEvent) => void, onConnect: () => void) {
  const handlers = useRef({ onEvent, onConnect });
  useEffect(() => {
    handlers.current = { onEvent, onConnect };
  });

  useEffect(() => {
    const source = new EventSource(url);
    source.onopen = () => handlers.current.onConnect();
    source.onmessage = (message) => handlers.current.onEvent(JSON.parse(message.data) as LiveEvent);
    return () => source.close();
  }, [url]);
}
