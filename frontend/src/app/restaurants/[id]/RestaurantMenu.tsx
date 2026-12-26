"use client";

import { ArrowLeft, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { DishArt } from "@/components/DishArt";
import { PageWithTicket } from "@/components/TicketPanel";
import { VegMark } from "@/components/VegMark";
import { api, errorText, rupees, toYou } from "@/lib/api";
import { splitSize } from "@/lib/dishes";
import { leaveForGenie } from "@/lib/handoff";
import type { Menu } from "@/lib/types";
import { useAddDish } from "@/lib/useAddDish";
import { useTicket } from "@/lib/useTicket";

type MenuDish = Menu["dishes"][number];

const SPICE = ["Not spicy", "Very mild", "Mild", "Medium spicy", "Spicy", "Very spicy"];

export function RestaurantMenu({ id }: { id: string }) {
  const router = useRouter();
  const ticket = useTicket();
  const { add, adding, messages } = useAddDish(ticket.setCart);
  const [menu, setMenu] = useState<Menu | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Menu>(`/restaurants/${encodeURIComponent(id)}/menu`).then(setMenu, (cause) => setError(errorText(cause)));
  }, [id]);

  if (!menu) {
    return (
      <PageWithTicket ticket={ticket}>
        <div className="p-8">
          {error ? <p role="alert">{error}</p> : <p role="status">Opening the menu</p>}
          {error && (
            <Link href="/restaurants" className="btn btn-main mt-4">
              See all restaurants
            </Link>
          )}
        </div>
      </PageWithTicket>
    );
  }

  const { restaurant } = menu;
  const canOrder = restaurant.isOpen && restaurant.deliversToYou;
  const suitable = groupBySize(menu.dishes.filter((dish) => dish.suitable));
  const leftOut = groupBySize(menu.dishes.filter((dish) => !dish.suitable));
  const onTicket = (dish: MenuDish) => ticket.cart.items.find((line) => line.dishId === dish.id)?.quantity;

  return (
    <PageWithTicket ticket={ticket}>
      <header className="bg-leaf-soft">
        <div className="mx-auto max-w-4xl px-4 pt-5 pb-6 sm:px-6">
          <Link
            href="/restaurants"
            className="inline-flex items-center gap-1.5 text-leaf-dark underline-offset-4 hover:underline"
          >
            <ArrowLeft size={17} aria-hidden /> All restaurants
          </Link>
          <h1 className="mt-3 text-5xl sm:text-6xl">{restaurant.name}</h1>
          <p className="mt-1">
            {restaurant.cuisine}, rated {restaurant.rating}, {restaurant.distanceKm} km away, open{" "}
            {restaurant.openHours}
          </p>
          {canOrder ? (
            <button
              className="btn btn-main mt-4"
              onClick={() => {
                leaveForGenie(`Order from ${restaurant.name}, whatever you recommend`);
                router.push("/");
              }}
            >
              Let Genie choose
            </button>
          ) : (
            <p role="status" className="mt-4 w-fit rounded-md bg-mirchi-soft px-3 pt-2 pb-1.5 text-mirchi">
              {restaurant.isOpen
                ? `This kitchen only delivers in ${restaurant.city}.`
                : "This kitchen is closed right now."}
            </p>
          )}
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
        {suitable.length === 0 && <p>Nothing on this menu fits your diet and allergies.</p>}
        <ul className="grid gap-x-8 gap-y-7 sm:grid-cols-2">
          {suitable.map(([base, sizes]) => (
            <li key={base} className="flex gap-4">
              <DishArt name={base} className="size-26" />
              <div className="min-w-0 flex-1">
                <h2 className="flex items-start gap-2 text-2xl">
                  <span className="mt-0.5">
                    <VegMark type={sizes[0]!.vegType} />
                  </span>
                  {base}
                </h2>
                <p className="text-[0.95rem] text-kokum-soft">{SPICE[sizes[0]!.spiceLevel]}</p>
                <ul className="mt-1.5 divide-y divide-steel-line">
                  {sizes.map((dish) => (
                    <li key={dish.id} className="flex items-center gap-3 py-1">
                      <span className="flex-1 leading-tight">
                        {splitSize(dish.name).size}
                        <span className={`block text-sm ${onTicket(dish) ? "text-leaf" : "text-kokum-soft"}`}>
                          {onTicket(dish)
                            ? `${onTicket(dish)} on your ticket`
                            : `Rated ${dish.rating}${dish.etaMinutes ? `, ${dish.etaMinutes} min` : ""}`}
                        </span>
                      </span>
                      <span className="font-sign text-xl font-semibold tabular-nums">{rupees(dish.price)}</span>
                      <button
                        aria-label={`Add ${dish.name}`}
                        disabled={!canOrder || adding === dish.id}
                        onClick={() => add(dish)}
                        className="btn btn-main size-11 rounded-full p-0"
                      >
                        <Plus size={20} aria-hidden />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ul>

        {leftOut.length > 0 && (
          <details className="mt-10 border-t-4 border-steel-line pt-4">
            <summary className="font-sign text-2xl font-semibold">
              {leftOut.length} {leftOut.length === 1 ? "dish" : "dishes"} left out for you
            </summary>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2">
              {leftOut.map(([base, sizes]) => (
                <li key={base} className="flex items-center gap-3">
                  <DishArt name={base} className="size-14 opacity-60 grayscale" />
                  <span className="leading-snug">
                    <span className="font-semibold">{base}</span>
                    <span className="block text-[0.95rem] text-kokum-soft">{toYou(sizes[0]!.problems.join(" "))}</span>
                  </span>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
      {messages}
    </PageWithTicket>
  );
}

/**
 * One entry for each dish, with its sizes from the cheapest to the most expensive.
 * Some kitchens list the same dish and size twice: the better rated one is shown.
 */
function groupBySize(dishes: MenuDish[]): [string, MenuDish[]][] {
  const byName = new Map<string, MenuDish>();
  for (const dish of dishes.toSorted((a, b) => a.rating - b.rating)) {
    const { base, size } = splitSize(dish.name);
    byName.set(`${base}, ${size}`, dish);
  }
  const sorted = [...byName.values()].sort((a, b) => a.price - b.price);
  return [...Map.groupBy(sorted, (dish) => splitSize(dish.name).base)];
}
