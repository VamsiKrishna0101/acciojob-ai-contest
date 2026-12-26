"use client";

import { ChevronRight, Plus, Search } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { PageWithCart } from "@/components/CartBar";
import { DishCard } from "@/components/DishCard";
import { DishCutout } from "@/components/DishPhoto";
import { Rating } from "@/components/Rating";
import { api, errorText, toYou } from "@/lib/api";
import { distinctDishes } from "@/lib/dishes";
import { lookOf } from "@/lib/looks";
import { allergenWords, dietWord, type Cart, type Profile, type SearchHit, type SearchResult } from "@/lib/types";
import { useAddDish } from "@/lib/useAddDish";
import { useCart } from "@/lib/useCart";

/** Each cuisine and the dish that stands for it. */
const CUISINES = [
  ["South Indian", "Idli Sambar"],
  ["North Indian", "Paneer Butter Masala"],
  ["Biryani", "Paneer Biryani"],
  ["Chinese", "Veg Hakka Noodles"],
  ["Street Food", "Bhel Puri"],
  ["Healthy", "Quinoa Salad"],
  ["Desserts", "Chocolate Brownie"],
  ["Seafood", "Prawn Curry"],
] as const;

/** Filters that can be on or off. The names are those of the search API. */
const TOGGLES = [
  { label: "Under ₹200", name: "maxPrice", value: "200" },
  { label: "Within 30 min", name: "maxEtaMinutes", value: "30" },
  { label: "Spicy", name: "minSpice", value: "4" },
  { label: "Mild", name: "maxSpice", value: "2" },
];
const SORTS = [
  { label: "Top rated", value: "rating" },
  { label: "Cheapest first", value: "price" },
  { label: "Fastest first", value: "eta" },
];
const ALL_IN_CITY = "20";
const DISHES = 4;

const chip =
  "inline-flex min-h-10 items-center gap-2 rounded-full border-[1.5px] border-edge bg-white px-4 font-semibold whitespace-nowrap transition-colors hover:border-black aria-pressed:border-black aria-pressed:bg-black aria-pressed:text-white";

export function RestaurantList() {
  const cartState = useCart();
  const { add, adding, messages } = useAddDish(cartState.setCart);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [error, setError] = useState("");
  /** What is cooking in this city for this user. No cuisine leads to an empty page. */
  const [cuisines, setCuisines] = useState<string[]>([]);

  // The filters live in the address, so Back returns to the same list.
  const filters = useSearchParams();
  const [text, setText] = useState(filters.get("query") ?? "");
  function setFilter(name: string, value: string | null) {
    const next = new URLSearchParams(window.location.search);
    if ((next.get(name) ?? "") === (value ?? "")) return;
    if (value) next.set(name, value);
    else next.delete(name);
    window.history.replaceState(null, "", `${window.location.pathname}?${next}`);
  }

  useEffect(() => {
    api<Profile>("/profile").then(setProfile, () => {});
    api<SearchResult>(`/restaurants?limit=${ALL_IN_CITY}`).then(
      ({ restaurants }) => setCuisines(restaurants.map((restaurant) => restaurant.cuisine)),
      () => {},
    );
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setFilter("query", text.trim()), 300);
    return () => clearTimeout(timer);
  }, [text]);

  const search = filters.toString();
  useEffect(() => {
    let current = true; // An older, slower answer must not replace a newer one.
    const params = new URLSearchParams(search);
    params.set("limit", ALL_IN_CITY);
    api<SearchResult>(`/restaurants?${params}`).then(
      (next) => {
        if (!current) return;
        setResult(next);
        setError("");
      },
      (cause) => current && setError(errorText(cause)),
    );
    return () => {
      current = false;
    };
  }, [search]);

  const avoided = allergenWords(profile?.allergens ?? []);
  const hits = result?.noMatch ? result.noMatch.alternatives : (result?.restaurants ?? []);

  return (
    <PageWithCart state={cartState}>
      <div className="mx-auto max-w-[88rem] px-4 pt-3 pb-10 lg:px-10 lg:pt-5">
        <div className="gap-10 lg:flex lg:items-end lg:justify-between">
          <div>
            <h1 className="display text-[3.25rem] lg:text-[clamp(4rem,7vw,7rem)]">
              {profile ? `Open now in ${profile.city}` : "Open now"}
            </h1>
            {profile && (
              <p className="mt-2 lg:text-lg">
                Only {dietWord(profile.diet)} dishes{avoided && ` without ${avoided}`}.{" "}
                <Link href="/profile" className="link-inline">
                  Change this
                </Link>
              </p>
            )}
          </div>
          <label className="relative mt-4 block lg:mb-1 lg:w-96 lg:shrink-0">
            <span className="sr-only">Search for a dish or a restaurant</span>
            <Search size={19} aria-hidden className="absolute top-1/2 left-4.5 -translate-y-1/2" />
            <input
              type="search"
              value={text}
              maxLength={100}
              onChange={(event) => setText(event.target.value)}
              placeholder="Search dishes or restaurants"
              className="field min-h-13 rounded-full pl-12 text-lg placeholder:text-muted"
            />
          </label>
        </div>

        <ul
          aria-label="Cuisines"
          className="-mx-4 mt-4 flex min-h-32 [scrollbar-width:none] gap-2 overflow-x-auto px-4 lg:mx-0 lg:min-h-40 lg:gap-3 lg:px-0"
        >
          {CUISINES.filter(([cuisine]) => cuisines.includes(cuisine)).map(([cuisine, dish]) => {
            const on = filters.get("cuisine") === cuisine;
            return (
              <li key={cuisine} className="w-32 shrink-0 lg:w-auto lg:max-w-64 lg:flex-1">
                <button
                  aria-pressed={on}
                  onClick={() => setFilter("cuisine", on ? null : cuisine)}
                  style={{ backgroundColor: on ? undefined : lookOf(dish).colour }}
                  className="group flex size-full flex-col rounded-2xl p-3 text-left aria-pressed:bg-black aria-pressed:text-white lg:p-4"
                >
                  <span className="display text-[1.375rem] lg:text-[1.75rem]">{cuisine}</span>
                  <DishCutout
                    name={dish}
                    sizes="200px"
                    className="min-h-14 w-full flex-1 transition-transform duration-300 group-hover:scale-110"
                  />
                </button>
              </li>
            );
          })}
        </ul>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {TOGGLES.map(({ label, name, value }) => {
            const on = filters.get(name) === value;
            return (
              <button key={label} aria-pressed={on} onClick={() => setFilter(name, on ? null : value)} className={chip}>
                {label}
              </button>
            );
          })}
          <label className="sm:ml-auto">
            <span className="sr-only">Sort by</span>
            <select
              value={filters.get("sortBy") ?? "rating"}
              onChange={(event) => setFilter("sortBy", event.target.value)}
              className="field min-h-10 w-auto rounded-full border-edge py-1 font-semibold"
            >
              {SORTS.map(({ label, value }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {error && (
          <p role="alert" className="mt-6 rounded-2xl bg-bad-soft p-4 text-bad">
            {error}
          </p>
        )}
        {!result && !error && <Loading />}
        {result?.noMatch && (
          <div role="status" className="mt-6 rounded-2xl bg-warn-soft p-4 lg:text-lg">
            <p className="font-semibold">{toYou(result.noMatch.reason)}</p>
            {hits.length > 0 && <p>These come closest and are safe for you.</p>}
          </div>
        )}

        <div className="mt-4 space-y-10 lg:mt-6 lg:space-y-14">
          {hits.map((hit) => (
            <RestaurantRow key={hit.id} hit={hit} cart={cartState.cart} adding={adding} onAdd={add} />
          ))}
        </div>
      </div>
      {messages}
    </PageWithCart>
  );
}

/** One restaurant with its best dishes for this user. */
function RestaurantRow({
  hit,
  cart,
  adding,
  onAdd,
}: {
  hit: SearchHit;
  cart: Cart;
  adding: string;
  onAdd: (dish: { id: string; name: string }) => void;
}) {
  return (
    <section aria-label={hit.name} className="border-t-2 border-black pt-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="display text-[2rem] lg:text-[2.75rem]">
            <Link href={`/restaurants/${hit.id}`} className="hover:underline">
              {hit.name}
            </Link>
          </h2>
          <p className="mt-1 flex flex-wrap items-center gap-x-4 text-muted lg:text-lg">
            <Rating value={hit.rating} />
            <span>{hit.cuisine}</span>
            <span>From {hit.etaMinutes} min</span>
          </p>
        </div>
        <Link href={`/restaurants/${hit.id}`} className="link inline-flex shrink-0 items-center gap-0.5">
          Full menu<span className="sr-only"> of {hit.name}</span>
          <ChevronRight size={16} aria-hidden />
        </Link>
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-4 lg:gap-x-4">
        {distinctDishes(hit.dishes)
          .slice(0, DISHES)
          .map((dish) => ({ ...dish, count: cart.items.find((line) => line.dishId === dish.id)?.quantity }))
          .map((dish) => (
            <li key={dish.id}>
              <DishCard
                name={dish.name}
                price={dish.price}
                vegType={dish.vegType}
                action={
                  <button
                    aria-label={`Add ${dish.name} from ${hit.name}`}
                    disabled={adding === dish.id}
                    onClick={() => onAdd(dish)}
                    className={`absolute right-2 bottom-2 flex size-11 items-center justify-center rounded-full text-lg font-bold text-white transition-colors ${dish.count ? "bg-good" : "bg-black hover:bg-[#3a3a3a]"}`}
                  >
                    {dish.count ?? <Plus size={22} strokeWidth={2.5} aria-hidden />}
                  </button>
                }
              />
            </li>
          ))}
      </ul>
    </section>
  );
}

function Loading() {
  return (
    <div className="mt-7 space-y-10">
      <p role="status" className="sr-only">
        Finding what is open
      </p>
      {[1, 2, 3].map((row) => (
        <div key={row}>
          <div className="skeleton h-9 w-64 rounded-lg" />
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[1, 2, 3, 4].map((card) => (
              <div key={card} className="skeleton aspect-6/5" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
