"use client";

import { ArrowLeft, ChevronDown, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PageWithCart } from "@/components/CartPanel";
import { DishPhoto } from "@/components/DishPhoto";
import { MenuList } from "@/components/MenuList";
import { Rating } from "@/components/Rating";
import { api, errorText, toYou } from "@/lib/api";
import { groupBySize } from "@/lib/dishes";
import { leaveForGenie } from "@/lib/handoff";
import type { Menu } from "@/lib/types";
import { useAddDish } from "@/lib/useAddDish";
import { useCart } from "@/lib/useCart";

const COVER_PHOTOS = 3;

export function RestaurantMenu({ id }: { id: string }) {
  const router = useRouter();
  const cartState = useCart();
  const { add, adding, messages } = useAddDish(cartState.setCart);
  const [menu, setMenu] = useState<Menu | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Menu>(`/restaurants/${encodeURIComponent(id)}/menu`).then(setMenu, (cause) => setError(errorText(cause)));
  }, [id]);

  if (!menu) {
    return (
      <PageWithCart state={cartState}>
        <div className="mx-auto max-w-5xl px-4 py-7 sm:px-8">
          {error ? (
            <>
              <p role="alert">{error}</p>
              <Link href="/restaurants" className="btn btn-main mt-4">
                See all restaurants
              </Link>
            </>
          ) : (
            <>
              <p role="status" className="sr-only">
                Opening the menu
              </p>
              <div className="skeleton h-48 rounded-2xl" />
              <div className="skeleton mt-6 h-8 w-64" />
              <div className="skeleton mt-8 h-72" />
            </>
          )}
        </div>
      </PageWithCart>
    );
  }

  const { restaurant } = menu;
  const canOrder = restaurant.isOpen && restaurant.deliversToYou;
  const suitable = groupBySize(menu.dishes.filter((dish) => dish.suitable));
  const leftOut = groupBySize(menu.dishes.filter((dish) => !dish.suitable));

  return (
    <PageWithCart state={cartState}>
      <div className="mx-auto max-w-5xl px-4 pt-4 pb-10 sm:px-8 sm:pt-6">
        <Link href="/restaurants" className="link inline-flex min-h-11 items-center gap-1.5">
          <ArrowLeft size={17} aria-hidden /> All restaurants
        </Link>
        {suitable.length > 0 && (
          <div aria-hidden className="mt-2 flex h-36 gap-1.5 overflow-hidden rounded-2xl sm:h-52">
            {suitable.slice(0, COVER_PHOTOS).map(([base]) => (
              <DishPhoto key={base} name={base} sizes="(min-width: 640px) 340px, 50vw" className="h-full flex-1" />
            ))}
          </div>
        )}
        <header className="mt-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <div>
            <h1 className="display text-[2.5rem] sm:text-[3.5rem]">{restaurant.name}</h1>
            <p className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-muted">
              <Rating value={restaurant.rating} />
              <span>{restaurant.cuisine}</span>
              <span>{restaurant.distanceKm} km away</span>
              <span>Open {restaurant.openHours}</span>
            </p>
          </div>
          {canOrder ? (
            <button
              className="btn btn-main"
              onClick={() => {
                leaveForGenie(`Order from ${restaurant.name}, whatever you recommend`);
                router.push("/");
              }}
            >
              Let Genie choose
            </button>
          ) : (
            <p role="status" className="rounded-lg bg-bad-soft px-3 py-2 font-medium text-bad">
              {restaurant.isOpen
                ? `This kitchen only delivers in ${restaurant.city}.`
                : "This kitchen is closed right now."}
            </p>
          )}
        </header>

        {suitable.length === 0 && <p className="mt-8">Nothing on this menu fits your diet and allergies.</p>}
        <div className="mt-8 border-t border-line pt-8">
          <MenuList
            entries={suitable}
            inCart={(dish) => cartState.cart.items.find((line) => line.dishId === dish.id)?.quantity}
            isDisabled={(dish) => !canOrder || adding === dish.id}
            onAdd={add}
          />
        </div>

        {leftOut.length > 0 && (
          <details className="group mt-8 rounded-2xl bg-page p-5">
            <summary className="flex list-none items-center gap-3 font-semibold [&::-webkit-details-marker]:hidden">
              <ShieldCheck size={20} aria-hidden className="text-good" />
              <span className="flex-1">
                {leftOut.length} {leftOut.length === 1 ? "dish" : "dishes"} left out for you
              </span>
              <ChevronDown size={20} aria-hidden className="text-muted transition-transform group-open:rotate-180" />
            </summary>
            <ul className="mt-5 grid gap-5 sm:grid-cols-2">
              {leftOut.map(([base, sizes]) => (
                <li key={base} className="flex items-center gap-3">
                  <DishPhoto name={base} sizes="56px" className="size-14 rounded-lg opacity-60 grayscale" />
                  <span className="leading-snug">
                    <span className="block font-medium">{base}</span>
                    <span className="block text-[0.8125rem] text-muted">{toYou(sizes[0]!.problems.join(" "))}</span>
                  </span>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
      {messages}
    </PageWithCart>
  );
}
