"use client";

import { Plus, Search } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { DishArt } from "@/components/DishArt";
import { PageWithTicket } from "@/components/TicketPanel";
import { VegMark } from "@/components/VegMark";
import { api, errorText, rupees, toYou } from "@/lib/api";
import { distinctDishes } from "@/lib/dishes";
import { allergenWords, dietWord, type Profile, type SearchHit, type SearchResult } from "@/lib/types";
import { useAddDish } from "@/lib/useAddDish";
import { useTicket } from "@/lib/useTicket";

/** Each cuisine and the plate that stands for it. */
const CUISINES = [
  ["South Indian", "Masala Dosa"],
  ["North Indian", "Dal Makhani"],
  ["Biryani", "Veg Dum Biryani"],
  ["Chinese", "Veg Hakka Noodles"],
  ["Street Food", "Pani Puri"],
  ["Healthy", "Quinoa Salad"],
  ["Desserts", "Gulab Jamun"],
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
const PLATES = 4;

export function RestaurantList() {
  const ticket = useTicket();
  const { add, adding, messages } = useAddDish(ticket.setCart);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [error, setError] = useState("");
  /** What is cooking in this city for this user. No plate leads to an empty page. */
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
    <PageWithTicket ticket={ticket}>
      <div className="mx-auto max-w-4xl px-4 py-7 sm:px-6">
        <h1 className="text-5xl">{profile ? `Cooking now in ${profile.city}` : "Cooking now"}</h1>
        {profile && (
          <p className="mt-2">
            Only {dietWord(profile.diet)} dishes{avoided && ` without ${avoided}`}, from kitchens that are open.{" "}
            <Link href="/profile" className="text-leaf underline underline-offset-4">
              Change this
            </Link>
          </p>
        )}

        <label className="relative mt-5 block">
          <span className="sr-only">Search for a dish or a restaurant</span>
          <Search size={19} aria-hidden className="absolute top-1/2 left-3.5 -translate-y-1/2 text-kokum-soft" />
          <input
            type="search"
            value={text}
            maxLength={100}
            onChange={(event) => setText(event.target.value)}
            placeholder="Dosa, biryani, Spice House 7"
            className="field min-h-12 pl-11"
          />
        </label>

        <ul
          aria-label="Cuisines"
          className="-mx-4 mt-5 flex min-h-30 gap-1 overflow-x-auto px-4 pb-2 sm:mx-0 sm:gap-4 sm:px-0"
        >
          {CUISINES.filter(([cuisine]) => cuisines.includes(cuisine)).map(([cuisine, plate]) => {
            const on = filters.get("cuisine") === cuisine;
            return (
              <li key={cuisine}>
                <button
                  aria-pressed={on}
                  onClick={() => setFilter("cuisine", on ? null : cuisine)}
                  className="group flex w-22 flex-col items-center gap-1.5 rounded-lg py-1.5"
                >
                  <DishArt
                    name={plate}
                    className="size-18 rounded-full transition-transform duration-200 group-hover:rotate-12 group-aria-pressed:ring-4 group-aria-pressed:ring-haldi"
                  />
                  <span className="text-[0.95rem] leading-tight whitespace-nowrap group-aria-pressed:font-semibold">
                    {cuisine}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {TOGGLES.map(({ label, name, value }) => {
            const on = filters.get(name) === value;
            return (
              <button
                key={label}
                aria-pressed={on}
                onClick={() => setFilter(name, on ? null : value)}
                className="min-h-10 rounded-full border-[1.5px] border-steel-line bg-white px-4 pt-1 hover:border-kokum aria-pressed:border-leaf aria-pressed:bg-leaf aria-pressed:text-white"
              >
                {label}
              </button>
            );
          })}
          <label className="ml-auto">
            <span className="sr-only">Sort by</span>
            <select
              value={filters.get("sortBy") ?? "rating"}
              onChange={(event) => setFilter("sortBy", event.target.value)}
              className="field w-auto"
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
          <p role="alert" className="mt-6 rounded-lg bg-mirchi-soft p-3 text-mirchi">
            {error}
          </p>
        )}
        {!result && !error && (
          <p role="status" className="mt-8">
            Looking into the kitchens
          </p>
        )}
        {result?.noMatch && (
          <div role="status" className="mt-6 rounded-lg bg-haldi-soft p-4">
            <p className="font-semibold">{toYou(result.noMatch.reason)}</p>
            {hits.length > 0 && <p>These come closest and are safe for you:</p>}
          </div>
        )}

        <div className="mt-7 space-y-9">
          {hits.map((hit) => (
            <Counter key={hit.id} hit={hit} adding={adding} onAdd={add} />
          ))}
        </div>
      </div>
      {messages}
    </PageWithTicket>
  );
}

/** One restaurant, as plates standing on its steel counter. */
function Counter({
  hit,
  adding,
  onAdd,
}: {
  hit: SearchHit;
  adding: string;
  onAdd: (dish: { id: string; name: string }) => void;
}) {
  return (
    <section aria-label={hit.name}>
      <div className="flex flex-wrap items-baseline gap-x-4">
        <h2 className="text-[1.9rem]">
          <Link href={`/restaurants/${hit.id}`} className="hover:underline hover:decoration-2 hover:underline-offset-4">
            {hit.name}
          </Link>
        </h2>
        <p className="text-kokum-soft">
          {hit.cuisine}, rated {hit.rating}, from {hit.etaMinutes} min
        </p>
        <Link href={`/restaurants/${hit.id}`} className="ml-auto text-leaf underline underline-offset-4">
          Full menu<span className="sr-only"> of {hit.name}</span>
        </Link>
      </div>
      <ul className="-mx-4 mt-2 flex gap-3 overflow-x-auto border-b-4 border-steel-line px-4 pb-4 sm:mx-0 sm:grid sm:grid-cols-4 sm:px-0">
        {distinctDishes(hit.dishes)
          .slice(0, PLATES)
          .map((dish) => (
            <li key={dish.id} className="flex w-38 shrink-0 flex-col sm:w-auto">
              <span className="relative w-fit">
                <DishArt name={dish.name} className="size-30" />
                <button
                  aria-label={`Add ${dish.name} from ${hit.name}`}
                  disabled={adding === dish.id}
                  onClick={() => onAdd(dish)}
                  className="btn btn-main absolute right-0 bottom-0 size-11 rounded-full p-0"
                >
                  <Plus size={22} aria-hidden />
                </button>
              </span>
              <span className="mt-2 flex items-start gap-1.5 leading-snug">
                <span className="mt-0.5">
                  <VegMark type={dish.vegType} />
                </span>
                {dish.name}
              </span>
              <span className="mt-auto pt-0.5 font-sign text-xl font-semibold tabular-nums">{rupees(dish.price)}</span>
            </li>
          ))}
      </ul>
    </section>
  );
}
