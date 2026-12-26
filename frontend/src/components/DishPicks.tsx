import { distinctDishes } from "@/lib/dishes";
import type { ToolCall } from "@/lib/types";
import { DishCard } from "./DishCard";

const MAX_PICKS = 4;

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
    <ul className="grid grid-cols-2 gap-x-4 gap-y-5 sm:ml-11 sm:grid-cols-4">
      {picks.map(({ dish, restaurant }) => (
        <li key={dish.id}>
          <button
            onClick={() => onPick(`I'll take the ${dish.name} from ${restaurant.name}`)}
            className="group block w-full rounded-xl text-left"
          >
            <DishCard
              name={dish.name}
              price={dish.price}
              vegType={dish.veg_type}
              detail={`${restaurant.name}, ${dish.eta_minutes} min`}
            />
          </button>
        </li>
      ))}
    </ul>
  );
}
