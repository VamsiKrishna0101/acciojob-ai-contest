import type { BoardDish } from "@/lib/board";
import { rupees } from "@/lib/api";
import { shortName } from "@/lib/dishes";
import { DishPhoto } from "./DishPhoto";
import { VegMark } from "./VegMark";

const LOADING_TILES = 5;
/** On a laptop the first dish is as large as four others. On a phone all are equal, in one row to swipe. */
const GRID =
  "-mx-4 flex snap-x scroll-px-4 [scrollbar-width:none] gap-3 overflow-x-auto px-4 pb-1 lg:mx-0 lg:grid lg:grid-cols-3 xl:grid-cols-4 lg:gap-x-5 lg:gap-y-5 lg:overflow-visible lg:p-0";

interface GridProps {
  dishes: BoardDish[];
  /** How many of a dish are in the cart. */
  inCart: (dish: BoardDish) => number | undefined;
  isDisabled: (dish: BoardDish) => boolean;
  onAdd: (dish: BoardDish) => void;
}

export function DishGrid({ dishes, inCart, isDisabled, onAdd }: GridProps) {
  return (
    <ul aria-label="Dishes" className={GRID}>
      {dishes.map((dish, index) => (
        <li key={dish.id} className={tile(index)}>
          <Dish
            dish={dish}
            large={index === 0}
            count={inCart(dish)}
            disabled={isDisabled(dish)}
            onAdd={() => onAdd(dish)}
          />
        </li>
      ))}
    </ul>
  );
}

const tile = (index: number) =>
  `flex w-40 shrink-0 snap-start flex-col lg:w-auto ${index === 0 ? "lg:col-span-2 lg:row-span-2 lg:min-h-[22rem]" : ""}`;
const photo = (large: boolean) =>
  `aspect-3/2 w-full rounded-xl lg:aspect-auto ${large ? "lg:min-h-0 lg:flex-1 lg:rounded-2xl" : "lg:h-[clamp(6.5rem,50vh_-_14.5rem,12rem)]"}`;

function Dish({
  dish,
  large,
  count,
  disabled,
  onAdd,
}: {
  dish: BoardDish;
  large: boolean;
  count?: number;
  disabled: boolean;
  onAdd: () => void;
}) {
  const time = dish.etaMinutes ? `${dish.etaMinutes} min` : `rated ${dish.rating}`;
  const button = count
    ? "bg-good-soft text-good"
    : `btn-plain text-brand ${large ? "lg:border-brand lg:bg-brand lg:text-white lg:hover:bg-brand-dark" : ""}`;
  return (
    <>
      <DishPhoto
        name={dish.name}
        sizes={large ? "(min-width: 1024px) 560px, 160px" : "(min-width: 1024px) 280px, 160px"}
        className={photo(large)}
      />
      <div
        className={`mt-2.5 flex flex-1 flex-col justify-between gap-2 lg:flex-none lg:flex-row ${large ? "lg:mt-3.5 lg:items-center" : "lg:items-start"}`}
      >
        <div className="min-w-0">
          <h2
            className={`text-[0.9375rem] leading-snug text-wrap ${large ? "lg:display lg:text-[1.75rem] 2xl:text-[2rem]" : ""}`}
          >
            <span className="mr-1.5 inline-block align-[-0.1em]">
              <VegMark type={dish.vegType} size={13} />
            </span>
            {shortName(dish.name)}
          </h2>
          {large && (
            <p className="mt-1.5 text-base text-muted max-lg:hidden">
              {dish.restaurantName}, {time}
            </p>
          )}
          <p className={`mt-0.5 text-[0.875rem] text-muted ${large ? "lg:hidden" : ""}`}>
            <span className="font-medium text-ink">{rupees(dish.price)}</span>, {time}
            <span className="block truncate">{dish.restaurantName}</span>
          </p>
        </div>
        <button
          aria-label={`Add ${dish.name} from ${dish.restaurantName}`}
          disabled={disabled}
          onClick={onAdd}
          className={`btn min-h-10 shrink-0 px-4 text-[0.875rem] whitespace-nowrap ${button} ${large ? "lg:min-h-12 lg:px-6 lg:text-base" : ""}`}
        >
          {count ? `${count} in cart` : "Add"}
          {large && !count && <span className="-ml-1 max-lg:hidden">for {rupees(dish.price)}</span>}
        </button>
      </div>
    </>
  );
}

export function DishGridLoading() {
  return (
    <div aria-hidden className={GRID}>
      {Array.from({ length: LOADING_TILES }, (_, index) => (
        <div key={index} className={tile(index)}>
          <span className={`skeleton block ${photo(index === 0)}`} />
          <span className="skeleton mt-3 block h-4 w-2/3" />
          <span className="skeleton mt-2 mb-4 block h-4 w-1/3" />
        </div>
      ))}
    </div>
  );
}
