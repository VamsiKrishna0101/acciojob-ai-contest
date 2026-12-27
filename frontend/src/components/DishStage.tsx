import { Check, Plus } from "lucide-react";
import { useState } from "react";
import { rupees } from "@/lib/api";
import type { BoardDish } from "@/lib/dishes";
import { shortName, splitSize } from "@/lib/dishes";
import { DishCutout } from "./DishPhoto";
import { Showpiece, Stage } from "./Stage";
import { VegMark } from "./VegMark";

/** One dish on the stage, the others in a row below it. A tap on one of them puts it on the stage. */
export function DishStage({
  title,
  note,
  rules,
  dishes,
  inCart,
  isDisabled,
  onAdd,
}: {
  title: string;
  note?: string;
  /** What every dish here has passed. The server checks it again before the cart takes a dish. */
  rules: string[];
  dishes: BoardDish[];
  /** How many of a dish are in the cart. */
  inCart: (dish: BoardDish) => number | undefined;
  isDisabled: (dish: BoardDish) => boolean;
  onAdd: (dish: BoardDish) => void;
}) {
  const [picked, setPicked] = useState("");
  const dish = dishes.find(({ id }) => id === picked) ?? dishes[0]!;
  const count = inCart(dish);
  const { base, size } = splitSize(dish.name);

  return (
    <Stage dish={dish.name}>
      <header className="xl:max-w-[calc(100%-31rem)]">
        <h1 className="text-xl leading-tight lg:text-[1.625rem]">{title}</h1>
        {note && <p className="mt-0.5 leading-snug lg:text-lg">{note}</p>}
        <ul aria-label="Checked for you" className="mt-1 flex flex-wrap gap-x-3.5 font-medium max-lg:text-sm">
          {rules.map((rule) => (
            <li key={rule} className="flex items-center gap-1">
              <Check size={16} strokeWidth={3} aria-hidden /> {rule}
            </li>
          ))}
        </ul>
      </header>

      <Showpiece
        dish={dish.name}
        className="mt-2 h-34 max-lg:[@media(max-height:640px)]:h-24 lg:h-auto lg:min-h-48 lg:flex-1"
      />

      <div className="mt-2 flex items-end justify-between gap-4 lg:mt-3 lg:gap-8">
        <div className="min-w-0">
          <h2 className="display text-[1.75rem] lg:text-[clamp(2.25rem,4.2vw,4rem)]">{base}</h2>
          <p className="mt-1 leading-snug font-medium text-pretty lg:mt-2 lg:text-lg">
            <VegMark type={dish.vegType} size={16} /> {size !== "Regular" && `${size}, `}
            {dish.etaMinutes ? `${dish.etaMinutes} min` : `rated ${dish.rating}`} from {dish.restaurantName}
          </p>
        </div>
        <button
          className="btn btn-main shrink-0 whitespace-nowrap lg:min-h-15 lg:px-9 lg:text-xl"
          disabled={isDisabled(dish)}
          onClick={() => onAdd(dish)}
        >
          {count ? `Add one more` : `Add for ${rupees(dish.price)}`}
        </button>
      </div>

      <ul
        aria-label="Dishes"
        className="-mx-4 mt-3 flex shrink-0 snap-x scroll-px-4 [scrollbar-width:none] gap-2 overflow-x-auto px-4 lg:-mx-10 lg:mt-4 lg:scroll-px-10 lg:gap-2.5 lg:px-10"
      >
        {dishes.map((other) => (
          <Tile
            key={other.id}
            dish={other}
            isOnStage={other === dish}
            count={inCart(other)}
            disabled={isDisabled(other)}
            onPick={() => setPicked(other.id)}
            onAdd={() => onAdd(other)}
          />
        ))}
      </ul>
    </Stage>
  );
}

function Tile({
  dish,
  isOnStage,
  count,
  disabled,
  onPick,
  onAdd,
}: {
  dish: BoardDish;
  isOnStage: boolean;
  count?: number;
  disabled: boolean;
  onPick: () => void;
  onAdd: () => void;
}) {
  return (
    <li
      className={`relative flex w-56 shrink-0 snap-start items-center gap-2.5 rounded-2xl p-2 pr-2.5 transition-colors lg:min-w-56 lg:flex-1 ${isOnStage ? "bg-white" : "bg-white/45 hover:bg-white/75"}`}
    >
      {/* Covers the whole tile, except for the button on top of it. */}
      <button aria-pressed={isOnStage} onClick={onPick} className="absolute inset-0 rounded-2xl">
        <span className="sr-only">Show {dish.name}</span>
      </button>
      <DishCutout name={dish.name} sizes="72px" className="h-14 w-16" />
      <span className="min-w-0 flex-1 text-[0.9375rem] leading-[1.15]">
        <span className="line-clamp-2 font-semibold">{shortName(dish.name)}</span>
        {rupees(dish.price)}
      </span>
      <button
        aria-label={`Add ${dish.name} from ${dish.restaurantName}`}
        disabled={disabled}
        onClick={onAdd}
        className={`relative flex size-11 shrink-0 items-center justify-center rounded-full text-lg font-bold transition-colors ${count ? "bg-good text-white" : "bg-black text-white hover:bg-[#3a3a3a]"}`}
      >
        {count ? (
          <span>
            {count}
            <span className="sr-only"> in cart</span>
          </span>
        ) : (
          <Plus size={22} strokeWidth={2.5} aria-hidden />
        )}
      </button>
    </li>
  );
}

/** The same shapes, while the food is on its way here. */
export function DishStageLoading({ title }: { title?: string }) {
  return (
    <div className="flex min-h-full flex-col bg-page px-4 pt-3 pb-3 lg:h-full lg:min-h-fit lg:px-10 lg:pt-16 lg:pb-5 xl:pt-5">
      {title ? (
        <h1 className="text-xl leading-tight lg:text-[1.625rem]">{title}</h1>
      ) : (
        <div className="skeleton h-7 w-56 rounded-lg" />
      )}
      <div aria-hidden className="mt-9 h-36 lg:h-auto lg:min-h-48 lg:flex-1">
        <div className="skeleton mx-auto aspect-square h-full rounded-full" />
      </div>
      <div aria-hidden className="skeleton mt-5 h-12 w-2/3 lg:mt-10 lg:h-14" />
      <div aria-hidden className="mt-4 flex gap-2.5 overflow-hidden lg:mt-10">
        {[1, 2, 3, 4].map((tile) => (
          <div key={tile} className="skeleton h-18 min-w-56 flex-1" />
        ))}
      </div>
    </div>
  );
}
