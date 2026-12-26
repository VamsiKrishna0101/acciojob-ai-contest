"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { DishArt } from "@/components/DishArt";
import { VegMark } from "@/components/VegMark";
import { api, errorText, rupees } from "@/lib/api";
import { allergenWords, DIETS, type CartLine, type VegType } from "@/lib/types";
import { useLive } from "@/lib/useLive";

interface Group {
  hostName: string;
  hostDiet: string;
  hostAllergens: string[];
  restaurant: { id: string; name: string; cuisine: string } | null;
  dishes: { id: string; name: string; price: number; vegType: VegType; spiceLevel: number }[];
  cart: { items: CartLine[]; total: number; maxTotal: number | null };
  additions: { guestName: string; dishName: string; quantity: number }[];
}

/** The page behind a group link. Friends add dishes, only the host can order. */
export function GuestOrder({ code }: { code: string }) {
  const [group, setGroup] = useState<Group | null>(null);
  const [closed, setClosed] = useState("");
  const [name, setName] = useState("");
  const [notice, setNotice] = useState<{ text: string; bad: boolean } | null>(null);
  const [adding, setAdding] = useState("");

  const load = useCallback(() => {
    api<Group>(`/group/${code}`).then(setGroup, (cause) => setClosed(errorText(cause)));
  }, [code]);
  useEffect(load, [load]);
  useLive(`/api/group/${code}/events`, load, load);

  async function add(dish: Group["dishes"][number]) {
    if (!name.trim()) {
      setNotice({ text: "Type your name first, so your friend knows who added it.", bad: true });
      document.getElementById("guest-name")?.focus();
      return;
    }
    setAdding(dish.id);
    try {
      setGroup(
        await api<Group>(`/group/${code}/items`, {
          method: "POST",
          body: { guestName: name, dishId: dish.id, quantity: 1 },
        }),
      );
      setNotice({ text: `${dish.name} added`, bad: false });
    } catch (cause) {
      setNotice({ text: errorText(cause), bad: true });
    } finally {
      setAdding("");
    }
  }

  if (closed) {
    return (
      <main className="mx-auto max-w-md px-5 py-20">
        <h1 className="text-4xl">This link is closed</h1>
        <p className="mt-2">{closed}</p>
        <Link href="/" className="btn btn-main mt-5">
          Start your own order
        </Link>
      </main>
    );
  }
  if (!group)
    return (
      <p role="status" className="p-10 text-center">
        Opening the group order
      </p>
    );

  const diet = DIETS.find((item) => item.value === group.hostDiet)?.label;
  const avoided = allergenWords(group.hostAllergens);

  return (
    <>
      <header className="bg-leaf py-7 text-white">
        <div className="mx-auto max-w-4xl px-5">
          <h1 className="text-4xl sm:text-5xl">
            {group.restaurant
              ? `${group.hostName} is ordering from ${group.restaurant.name}`
              : `${group.hostName} is choosing a restaurant`}
          </h1>
          <p className="mt-2 text-leaf-soft">
            {group.restaurant
              ? `Add what you want. ${group.hostName} checks the ticket and places the order.`
              : "The menu appears here as soon as the first dish is on the ticket."}
          </p>
        </div>
      </header>
      <div className="mx-auto grid max-w-4xl gap-6 px-5 py-6 md:grid-cols-[1fr_19rem]">
        <main>
          {group.restaurant && (
            <>
              <label className="block max-w-xs">
                Your name
                <input
                  id="guest-name"
                  value={name}
                  maxLength={30}
                  onChange={(event) => setName(event.target.value)}
                  className="field mt-1"
                />
              </label>
              <h2 className="mt-6 text-3xl">Menu</h2>
              <p className="text-kokum-soft">
                {diet} dishes only{avoided && `, without ${avoided}`}
              </p>
              <ul className="mt-3 divide-y-[1.5px] divide-steel-line">
                {group.dishes.map((dish) => (
                  <li key={dish.id} className="flex items-center gap-3 py-2.5">
                    <DishArt name={dish.name} className="size-14" />
                    <span className="flex-1 leading-snug">
                      {dish.name} <VegMark type={dish.vegType} size={13} />
                    </span>
                    <span className="font-sign text-xl font-semibold tabular-nums">{rupees(dish.price)}</span>
                    <button
                      aria-label={`Add ${dish.name}`}
                      disabled={adding === dish.id}
                      onClick={() => add(dish)}
                      className="btn btn-main size-11 p-0"
                    >
                      <Plus size={20} aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </main>
        <aside aria-label="Shared ticket" className="order-first md:order-none">
          <div className="ticket-paper px-5 pt-5 md:sticky md:top-5">
            <h2 className="text-2xl">Shared ticket</h2>
            <ul className="mt-2">
              {group.cart.items.map((line) => (
                <li key={line.dishId} className="flex justify-between gap-3">
                  <span>
                    {line.quantity} × {line.name}
                  </span>
                  <span className="tabular-nums">{rupees(line.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 flex items-baseline justify-between border-t border-dashed border-steel-line pt-2">
              <span className="text-kokum-soft">
                {group.cart.maxTotal ? `Limit ${rupees(group.cart.maxTotal)}` : "Total"}
              </span>
              <span className="font-sign text-2xl font-semibold tabular-nums">{rupees(group.cart.total)}</span>
            </p>
            {group.additions.length > 0 && (
              <ul className="mt-2 text-sm text-kokum-soft">
                {group.additions.map((addition, index) => (
                  <li key={index}>
                    {addition.guestName} added {addition.dishName}
                  </li>
                ))}
              </ul>
            )}
            <p role="status" className={`mt-2 ${notice?.bad ? "text-mirchi" : "text-leaf"}`}>
              {notice?.text}
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
