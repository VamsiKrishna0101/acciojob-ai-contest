import { rupees } from "@/lib/api";
import type { ToolCall } from "@/lib/types";
import { distinctDishes } from "@/lib/dishes";
import { DishArt } from "./DishArt";
import { VegMark } from "./VegMark";

const MAX_PICKS = 6;

/** Dishes from Genie's last search, shown when it is waiting for the user to choose. */
export function DishPicks({ calls, onPick }: { calls: ToolCall[]; onPick: (text: string) => void }) {
  const search = calls.findLast((call) => call.name === "search_restaurants" && call.output?.restaurants);
  const restaurants: any[] = search?.output.restaurants.length
    ? search.output.restaurants
    : (search?.output.no_match?.alternatives ?? []);
  const picks = restaurants
    .flatMap((restaurant) =>
      distinctDishes<any>(restaurant.dishes)
        .slice(0, 2)
        .map((dish) => ({ dish, restaurant })),
    )
    .slice(0, MAX_PICKS);
  if (picks.length === 0) return null;

  return (
    <ul className="mt-3 grid gap-2 sm:grid-cols-2">
      {picks.map(({ dish, restaurant }) => (
        <li key={dish.id}>
          <button
            onClick={() => onPick(`I'll take the ${dish.name} from ${restaurant.name}`)}
            className="flex h-full w-full items-center gap-3 rounded-lg border-[1.5px] border-steel-line bg-white p-2.5 text-left hover:border-leaf"
          >
            <DishArt name={dish.name} className="size-16" />
            <span className="min-w-0 flex-1">
              <span className="block leading-snug font-semibold">
                {dish.name} <VegMark type={dish.veg_type} size={13} />
              </span>
              <span className="block text-sm text-kokum-soft">
                {restaurant.name}, {dish.eta_minutes} min
              </span>
            </span>
            <span className="font-sign text-xl font-semibold tabular-nums">{rupees(dish.price)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
