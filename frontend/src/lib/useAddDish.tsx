"use client";

import { useRef, useState } from "react";
import { ApiError, api, errorText } from "./api";
import type { Cart } from "./types";

interface Wanted {
  id: string;
  name: string;
}

/** Adds dishes to the cart. The guardrails are on the server, this shows what they say. */
export function useAddDish(onCart: (cart: Cart) => void) {
  const [adding, setAdding] = useState("");
  const [notice, setNotice] = useState<{ text: string; bad: boolean } | null>(null);
  /** A dish from another restaurant, waiting for the user's decision. */
  const [conflict, setConflict] = useState<Wanted | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  async function add(dish: Wanted, replaceCart = false) {
    setAdding(dish.id);
    setNotice(null);
    try {
      onCart(await api<Cart>("/cart/items", { method: "POST", body: { dishId: dish.id, quantity: 1, replaceCart } }));
      setNotice({ text: `${dish.name} is in your cart`, bad: false });
    } catch (cause) {
      if (cause instanceof ApiError && cause.code === "DIFFERENT_RESTAURANT") {
        setConflict(dish);
        dialog.current?.showModal();
      } else {
        setNotice({ text: errorText(cause), bad: true });
      }
    } finally {
      setAdding("");
    }
  }

  const messages = (
    <>
      {/* The cart shows a new dish by itself, so only a screen reader needs the words. */}
      <p
        role="status"
        className={
          notice?.bad
            ? "pointer-events-none sticky bottom-4 z-20 mx-auto w-fit max-w-[90%] rounded-xl bg-bad px-4 py-2.5 font-medium text-white shadow-float"
            : "sr-only"
        }
      >
        {notice?.text}
      </p>
      <dialog
        ref={dialog}
        aria-labelledby="conflict-title"
        className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-2xl p-6 text-ink backdrop:bg-ink/50"
      >
        <h2 id="conflict-title" className="display text-[1.75rem]">
          Start a new cart?
        </h2>
        <p className="mt-2 text-muted">
          Your cart has dishes from another restaurant, and one order comes from one kitchen. To add {conflict?.name},
          the current cart is emptied.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <button
            className="btn btn-main"
            onClick={() => {
              dialog.current?.close();
              if (conflict) void add(conflict, true);
            }}
          >
            Empty it and add this
          </button>
          <button className="btn btn-plain" onClick={() => dialog.current?.close()}>
            Keep my cart
          </button>
        </div>
      </dialog>
    </>
  );

  return { add, adding, messages };
}
