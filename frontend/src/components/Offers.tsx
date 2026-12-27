import { rupees } from "@/lib/api";
import { shortName } from "@/lib/dishes";
import type { Offer } from "@/lib/offers";
import { DishPhoto } from "./DishPhoto";
import { VegMark } from "./VegMark";

/** The dishes Genie suggests, each with its reason. A tap chooses one, and Genie goes on from there. */
export function Offers({
  offers,
  disabled,
  onChoose,
}: {
  offers: Offer[];
  disabled: boolean;
  onChoose: (offer: Offer) => void;
}) {
  return (
    <ul aria-label="Choose a dish" className="my-3 space-y-2">
      {offers.map((offer) => {
        const { dish, why } = offer;
        return (
          <li key={dish.id}>
            <button
              disabled={disabled}
              onClick={() => onChoose(offer)}
              className="group flex w-full animate-offer items-stretch overflow-hidden rounded-2xl bg-page text-left ring-black transition-shadow ring-inset enabled:hover:ring-2"
            >
              <DishPhoto name={dish.name} sizes="96px" className="w-22 lg:w-20" />
              <span className="min-w-0 flex-1 px-3 py-2.5 leading-tight">
                <span className="flex items-start justify-between gap-2">
                  <span className="pt-0.5 text-[1.0625rem] leading-tight font-bold">{shortName(dish.name)}</span>
                  <span className="shrink-0 rounded-full bg-black px-2.5 py-1 leading-none font-bold text-white group-disabled:bg-muted">
                    {rupees(dish.price)}
                  </span>
                </span>
                {why && <span className="mt-1 block text-pretty">{why}</span>}
                <span className="mt-1 block text-[0.9375rem] text-muted">
                  <VegMark type={dish.vegType} size={14} /> {dish.etaMinutes && `${dish.etaMinutes} min from `}
                  {dish.restaurantName}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
