"use client";

import { useEffect, useRef, useState } from "react";
import { ApiError, api, errorText } from "./api";
import type { Cart } from "./types";

const NOTICE_MS = 3000;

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

  // Good news goes away by itself, a problem stays until the next try.
  useEffect(() => {
    if (!notice || notice.bad) return;
    const timer = setTimeout(() => setNotice(null), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  async function add(dish: Wanted, replaceCart = false) {
    setAdding(dish.id);
    setNotice(null);
    try {
      onCart(await api<Cart>("/cart/items", { method: "POST", body: { dishId: dish.id, quantity: 1, replaceCart } }));
      setNotice({ text: `${dish.name} is on your ticket`, bad: false });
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
      <p
        role="status"
        className={`pointer-events-none sticky bottom-4 z-20 mx-auto w-fit max-w-[90%] rounded-lg px-4 pt-2 pb-1.5 text-white ${notice ? "" : "invisible"} ${notice?.bad ? "bg-mirchi" : "bg-kokum"}`}
      >
        {notice?.text}
      </p>
      <dialog
        ref={dialog}
        aria-labelledby="conflict-title"
        className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-lg p-5 text-kokum backdrop:bg-kokum/60"
      >
        <h2 id="conflict-title" className="text-3xl">
          Start a new ticket?
        </h2>
        <p className="mt-2">
          Your ticket has dishes from another restaurant, and one order comes from one kitchen. To add {conflict?.name},
          the current ticket is emptied.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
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
            Keep my ticket
          </button>
        </div>
      </dialog>
    </>
  );

  return { add, adding, messages };
}
