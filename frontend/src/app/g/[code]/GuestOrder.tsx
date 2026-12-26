"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { DishPhoto } from "@/components/DishPhoto";
import { Logo } from "@/components/Logo";
import { MenuList } from "@/components/MenuList";
import { api, errorText, rupees } from "@/lib/api";
import { groupBySize } from "@/lib/dishes";
import { allergenWords, DIETS, type CartLine, type VegType } from "@/lib/types";
import { useLive } from "@/lib/useLive";

interface Group {
  hostName: string;
  hostDiet: string;
  hostAllergens: string[];
  restaurant: { id: string; name: string; cuisine: string } | null;
  dishes: { id: string; name: string; price: number; vegType: VegType; spiceLevel: number; rating: number }[];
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
        <Logo />
        <h1 className="mt-10 display text-[3.5rem]">This link is closed</h1>
        <p className="mt-2 text-muted">{closed}</p>
        <Link href="/" className="btn btn-main mt-6">
          Start your own order
        </Link>
      </main>
    );
  }
  if (!group) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-7 lg:px-10">
        <p role="status" className="sr-only">
          Opening the group order
        </p>
        <div className="skeleton h-10 w-72" />
        <div className="skeleton mt-8 h-96" />
      </div>
    );
  }

  const diet = DIETS.find((item) => item.value === group.hostDiet)?.label;
  const avoided = allergenWords(group.hostAllergens);

  return (
    <>
      <header className="bg-haldi">
        <div className="mx-auto max-w-6xl px-4 pt-4 pb-8 lg:px-10">
          <Logo />
          <h1 className="mt-8 display text-[2.75rem] sm:text-[clamp(3.5rem,6vw,5.5rem)]">
            {group.restaurant
              ? `${group.hostName} is ordering from ${group.restaurant.name}`
              : `${group.hostName} is choosing a restaurant`}
          </h1>
          <p className="mt-3 font-medium lg:text-lg">
            {group.restaurant
              ? `Add what you want. ${group.hostName} checks the cart and places the order.`
              : "The menu appears here as soon as the first dish is in the cart."}
          </p>
        </div>
      </header>
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-7 lg:gap-12 lg:px-10 md:grid-cols-[1fr_20rem]">
        <main>
          {group.restaurant && (
            <>
              <label className="block max-w-xs font-semibold">
                Your name
                <input
                  id="guest-name"
                  value={name}
                  maxLength={30}
                  onChange={(event) => setName(event.target.value)}
                  className="field mt-1.5 font-normal"
                />
              </label>
              <h2 className="display mt-9 text-[2.25rem]">Menu</h2>
              <p className="text-muted">
                {diet} dishes only{avoided && `, without ${avoided}`}
              </p>
              <div className="mt-6">
                <MenuList
                  entries={groupBySize(group.dishes)}
                  inCart={(dish) => group.cart.items.find((line) => line.dishId === dish.id)?.quantity}
                  isDisabled={(dish) => adding === dish.id}
                  onAdd={add}
                />
              </div>
            </>
          )}
        </main>
        <aside aria-label="Shared cart" className="order-first md:order-none">
          <div className="rounded-3xl bg-page p-5 md:sticky md:top-5">
            <h2 className="display text-[2.25rem]">Shared cart</h2>
            <ul className="mt-3 space-y-3">
              {group.cart.items.map((line) => (
                <li key={line.dishId} className="flex items-center gap-3">
                  <DishPhoto name={line.name} sizes="40px" className="size-12 rounded-xl" />
                  <span className="flex-1 leading-snug">
                    {line.quantity} × {line.name}
                  </span>
                  <span>{rupees(line.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 flex items-end justify-between border-t-2 border-black pt-4 text-lg font-bold">
              <span>Total</span>
              <span className="display text-[2.5rem]">{rupees(group.cart.total)}</span>
            </p>
            {group.cart.maxTotal && <p className="text-muted">The limit is {rupees(group.cart.maxTotal)}.</p>}
            {group.additions.length > 0 && (
              <ul className="mt-3 text-sm text-muted">
                {group.additions.map((addition, index) => (
                  <li key={index}>
                    {addition.guestName} added {addition.dishName}
                  </li>
                ))}
              </ul>
            )}
            <p role="status" className={`mt-3 font-semibold empty:hidden ${notice?.bad ? "text-bad" : "text-good"}`}>
              {notice?.text}
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
