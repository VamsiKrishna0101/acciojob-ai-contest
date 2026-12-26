"use client";

import { ArrowLeft, ChevronDown, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PageWithCart } from "@/components/CartBar";
import { DishCutout, DishPhoto } from "@/components/DishPhoto";
import { MenuList } from "@/components/MenuList";
import { Rating } from "@/components/Rating";
import { api, errorText, toYou } from "@/lib/api";
import { groupBySize } from "@/lib/dishes";
import { lookOf } from "@/lib/looks";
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
        <div className="mx-auto max-w-[88rem] px-4 py-5 lg:px-10">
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
      <div className="mx-auto max-w-[88rem] px-4 pt-1 pb-10 lg:px-10">
        <Link href="/restaurants" className="link inline-flex min-h-11 items-center gap-1.5">
          <ArrowLeft size={17} aria-hidden /> All restaurants
        </Link>
        <header
          className="mt-1 flex flex-col overflow-hidden rounded-3xl p-5 lg:min-h-64 lg:flex-row-reverse lg:items-center lg:p-8"
          style={{ backgroundColor: lookOf(suitable[0]?.[0] ?? "").colour }}
        >
          <div aria-hidden className="flex h-32 justify-center lg:h-52 lg:flex-1">
            {suitable.slice(0, COVER_PHOTOS).map(([base]) => (
              <DishCutout
                key={base}
                name={base}
                sizes="(min-width: 1024px) 300px, 160px"
                className="-mx-2 h-full max-w-72 min-w-0 flex-1 drop-shadow-[0_1rem_0.875rem_rgb(0_0_0/0.3)]"
              />
            ))}
          </div>
          <div className="max-lg:mt-4 lg:w-[46%]">
            <h1 className="display text-[3.25rem] lg:text-[clamp(3.5rem,6.4vw,6.5rem)]">{restaurant.name}</h1>
            <p className="mt-2 mb-4 flex flex-wrap items-center gap-x-5 font-medium lg:mt-3 lg:mb-5 lg:text-lg">
              <Rating value={restaurant.rating} />
              <span>{restaurant.cuisine}</span>
              <span>{restaurant.distanceKm} km away</span>
              <span>Open {restaurant.openHours}</span>
            </p>
            {canOrder ? (
              <button
                className="btn btn-main lg:min-h-15 lg:px-9 lg:text-xl"
                onClick={() => {
                  leaveForGenie(`Order from ${restaurant.name}, whatever you recommend`);
                  router.push("/");
                }}
              >
                Let Genie choose
              </button>
            ) : (
              <p role="status" className="w-fit rounded-xl bg-white px-3.5 py-2 font-semibold text-bad">
                {restaurant.isOpen
                  ? `This kitchen only delivers in ${restaurant.city}.`
                  : "This kitchen is closed right now."}
              </p>
            )}
          </div>
        </header>

        {suitable.length === 0 && <p className="mt-8">Nothing on this menu fits your diet and allergies.</p>}
        <div className="mt-8 lg:mt-10">
          <MenuList
            entries={suitable}
            inCart={(dish) => cartState.cart.items.find((line) => line.dishId === dish.id)?.quantity}
            isDisabled={(dish) => !canOrder || adding === dish.id}
            onAdd={add}
          />
        </div>

        {leftOut.length > 0 && (
          <details className="group mt-10 rounded-3xl bg-page p-5">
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
                  <DishPhoto name={base} sizes="56px" className="size-14 rounded-xl opacity-60 grayscale" />
                  <span className="leading-snug">
                    <span className="block font-semibold">{base}</span>
                    <span className="block text-sm text-muted">{toYou(sizes[0]!.problems.join(" "))}</span>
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
