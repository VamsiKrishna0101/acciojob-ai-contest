import { Plus } from "lucide-react";
import { rupees } from "@/lib/api";
import { splitSize, type MenuEntry } from "@/lib/dishes";
import type { VegType } from "@/lib/types";
import { DishPhoto } from "./DishPhoto";
import { VegMark } from "./VegMark";

const SPICE = ["Not spicy", "Very mild", "Mild", "Medium spicy", "Spicy", "Very spicy"];

interface MenuDish {
  id: string;
  name: string;
  price: number;
  vegType: VegType;
  spiceLevel: number;
  rating: number;
  etaMinutes?: number | null;
}

/** A menu: each dish once, with a price and a button for each size. */
export function MenuList<T extends MenuDish>({
  entries,
  inCart,
  isDisabled,
  onAdd,
}: {
  entries: MenuEntry<T>[];
  /** How many of a dish are in the cart. */
  inCart: (dish: T) => number | undefined;
  isDisabled: (dish: T) => boolean;
  onAdd: (dish: T) => void;
}) {
  return (
    <div className="@container">
      <ul className="grid gap-x-10 gap-y-9 @2xl:grid-cols-2">
        {entries.map(([base, sizes]) => (
          <li key={base} className="flex gap-4">
            <DishPhoto name={base} sizes="112px" className="size-24 rounded-xl sm:size-28" />
            <div className="min-w-0 flex-1">
              <h2 className="text-[1.0625rem]">
                <span className="mr-1.5 inline-block align-[-0.08em]">
                  <VegMark type={sizes[0]!.vegType} />
                </span>
                {base}
              </h2>
              <p className="text-[0.8125rem] text-muted">{SPICE[sizes[0]!.spiceLevel]}</p>
              <ul className="mt-1">
                {sizes.map((dish) => (
                  <li key={dish.id} className="flex items-center gap-3 py-1.5">
                    <span className="flex-1 leading-snug">
                      {splitSize(dish.name).size}
                      <span
                        className={`block text-[0.8125rem] ${inCart(dish) ? "font-medium text-good" : "text-muted"}`}
                      >
                        {inCart(dish)
                          ? `${inCart(dish)} in the cart`
                          : `Rated ${dish.rating}${dish.etaMinutes ? `, ${dish.etaMinutes} min` : ""}`}
                      </span>
                    </span>
                    <span className="font-semibold">{rupees(dish.price)}</span>
                    <button
                      aria-label={`Add ${dish.name}`}
                      disabled={isDisabled(dish)}
                      onClick={() => onAdd(dish)}
                      className="flex size-10 items-center justify-center rounded-lg bg-brand-soft text-brand transition-colors hover:bg-brand hover:text-white"
                    >
                      <Plus size={19} aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
