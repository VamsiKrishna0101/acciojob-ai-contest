"use client";

import { ChevronRight, Plus, Search } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { PageWithCart } from "@/components/CartBar";
import { DishCard } from "@/components/DishCard";
import { DishPhoto } from "@/components/DishPhoto";
import { Rating } from "@/components/Rating";
import { api, errorText, toYou } from "@/lib/api";
import { distinctDishes } from "@/lib/dishes";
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
  "inline-flex min-h-10 items-center gap-2 rounded-full border border-edge bg-white font-medium whitespace-nowrap transition-colors hover:border-ink aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-white";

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
      <div className="mx-auto max-w-5xl px-4 py-7 sm:px-8">
        <h1 className="display text-[2.25rem] sm:text-[2.75rem]">
          {profile ? `Open now in ${profile.city}` : "Open now"}
        </h1>
        {profile && (
          <p className="mt-1.5 text-muted">
            Only {dietWord(profile.diet)} dishes{avoided && ` without ${avoided}`}.{" "}
            <Link href="/profile" className="link-inline">
              Change this
            </Link>
          </p>
        )}

        <label className="relative mt-6 block">
          <span className="sr-only">Search for a dish or a restaurant</span>
          <Search size={19} aria-hidden className="absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={text}
            maxLength={100}
            onChange={(event) => setText(event.target.value)}
            placeholder="Search dishes or restaurants"
            className="field min-h-12 pl-11 text-base placeholder:text-muted"
          />
        </label>

        <ul
          aria-label="Cuisines"
          className="-mx-4 mt-4 flex min-h-13 [scrollbar-width:none] gap-2 overflow-x-auto px-4 py-1 sm:-mx-1 sm:flex-wrap sm:px-1"
        >
          {CUISINES.filter(([cuisine]) => cuisines.includes(cuisine)).map(([cuisine, dish]) => {
            const on = filters.get("cuisine") === cuisine;
            return (
              <li key={cuisine}>
                <button
                  aria-pressed={on}
                  onClick={() => setFilter("cuisine", on ? null : cuisine)}
                  className={`${chip} min-h-11 py-1 pr-4 pl-1.5`}
                >
                  <DishPhoto name={dish} sizes="32px" className="size-8 rounded-full" />
                  {cuisine}
                </button>
              </li>
            );
          })}
        </ul>

        <div className="mt-3 flex flex-wrap items-center gap-2 border-b border-line pb-5">
          {TOGGLES.map(({ label, name, value }) => {
            const on = filters.get(name) === value;
            return (
              <button
                key={label}
                aria-pressed={on}
                onClick={() => setFilter(name, on ? null : value)}
                className={`${chip} px-4`}
              >
                {label}
              </button>
            );
          })}
          <label className="sm:ml-auto">
            <span className="sr-only">Sort by</span>
            <select
              value={filters.get("sortBy") ?? "rating"}
              onChange={(event) => setFilter("sortBy", event.target.value)}
              className="field min-h-10 w-auto border-edge py-1 font-medium"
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
          <p role="alert" className="mt-6 rounded-xl bg-bad-soft p-4 text-bad">
            {error}
          </p>
        )}
        {!result && !error && <Loading />}
        {result?.noMatch && (
          <div role="status" className="mt-6 rounded-xl bg-warn-soft p-4">
            <p className="font-semibold">{toYou(result.noMatch.reason)}</p>
            {hits.length > 0 && <p>These come closest and are safe for you.</p>}
          </div>
        )}

        <div className="divide-y divide-line">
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
    <section aria-label={hit.name} className="py-7">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="display text-[1.75rem]">
            <Link href={`/restaurants/${hit.id}`} className="hover:text-brand">
              {hit.name}
            </Link>
          </h2>
          <p className="mt-1 flex flex-wrap items-center gap-x-4 text-muted">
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
      <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4">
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
                    className={`absolute right-2 bottom-2 flex size-11 items-center justify-center rounded-xl font-semibold shadow-float transition-colors hover:bg-brand hover:text-white ${dish.count ? "bg-good text-white" : "bg-white text-brand"}`}
                  >
                    {dish.count ?? <Plus size={22} aria-hidden />}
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
          <div className="skeleton h-6 w-48" />
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[1, 2, 3, 4].map((card) => (
              <div key={card} className="skeleton aspect-4/3" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
