import { useEffect, useState } from "react";
import { ApiError, api, errorText, toYou } from "./api";
import type { Cart, CartLine } from "./types";

/** Changing and sharing the cart. The rules are on the server, this keeps what they answered. */
export function useCartEditor(cart: Cart, onCart: (cart: Cart) => void) {
  const [error, setError] = useState("");
  /** The change that the user's own spending limit stopped. */
  const [overLimit, setOverLimit] = useState<{ line: CartLine; quantity: number } | null>(null);
  const [shareLink, setShareLink] = useState("");
  const [saving, setSaving] = useState(false);
  const contents = cart.items.map((item) => `${item.dishId}x${item.quantity}`).join();

  // An old error says nothing about a cart that has changed since, here or anywhere else.
  useEffect(() => {
    setError("");
    setOverLimit(null);
  }, [contents]);

  async function setQuantity(line: CartLine, quantity: number, dropLimit = false) {
    setSaving(true);
    setError("");
    setOverLimit(null);
    try {
      const body = dropLimit ? { quantity, maxTotal: null } : { quantity };
      onCart(await api<Cart>(`/cart/items/${line.dishId}`, { method: "PUT", body }));
    } catch (cause) {
      setError(errorText(cause));
      if (cause instanceof ApiError && cause.code === "OVER_MAX_TOTAL") setOverLimit({ line, quantity });
    } finally {
      setSaving(false);
    }
  }

  async function share() {
    try {
      const { code } = await api<{ code: string }>("/group", { method: "POST" });
      const url = `${window.location.origin}/g/${code}`;
      setShareLink(url);
      await navigator.clipboard?.writeText(url).catch(() => {});
    } catch (cause) {
      setError(errorText(cause));
    }
  }

  const problems = [error, ...cart.problems.map((problem) => toYou(problem.message))].filter(Boolean);
  const dropLimit = overLimit && cart.maxTotal && (() => setQuantity(overLimit.line, overLimit.quantity, true));
  return { setQuantity, saving, problems, dropLimit, share, shareLink };
}

export type CartEditor = ReturnType<typeof useCartEditor>;
