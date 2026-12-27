import { Clock, MapPin, TriangleAlert } from "lucide-react";
import { rupees, toYou } from "@/lib/api";
import type { Preview } from "@/lib/types";
import { DishCutout, DishPhoto } from "./DishPhoto";
import { Stage } from "./Stage";

/** The bill, before anything is ordered. The buttons send a normal chat message. */
export function OrderCheck({
  preview,
  disabled,
  onYes,
  onChange,
}: {
  preview: Preview;
  disabled: boolean;
  onYes: () => void;
  onChange: () => void;
}) {
  const dish: string = preview.items[0].name;
  return (
    <Stage dish={dish} label="Order preview">
      <div className="flex flex-1 flex-col gap-2.5 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:gap-10 lg:pt-10 xl:grid-cols-[minmax(0,1fr)_25rem]">
        <div className="flex min-w-0 flex-col">
          <h1 className="display pt-1 text-[2.25rem] lg:pt-0 lg:text-[clamp(4rem,8.4vw,9rem)]">
            {preview.isSecond ? "One more check" : "Ready to order?"}
          </h1>
          <DishCutout
            key={dish}
            name={dish}
            sizes="560px"
            className="-mt-[6%] min-h-40 flex-1 animate-serve drop-shadow-[0_1.5rem_1.25rem_rgb(0_0_0/0.3)] max-lg:hidden"
          />
        </div>
        <div className="flex flex-col rounded-[1.25rem] bg-white p-4 lg:max-h-full lg:rounded-3xl lg:self-start lg:p-6">
          <p className="leading-snug">
            {preview.isSecond
              ? "This order is above ₹2,000. Nothing has been ordered yet, so please confirm it again."
              : `From ${preview.restaurant.name}. Not ordered yet.`}
          </p>
          <ul className="mt-3 space-y-2.5 lg:mt-5 lg:space-y-3">
            {preview.items.map((item: any) => (
              <li key={item.dish_id} className="flex items-center gap-3">
                <DishPhoto name={item.name} sizes="56px" className="size-12 rounded-xl" />
                <span className="flex-1 leading-tight font-semibold">
                  {item.quantity} × {item.name}
                </span>
                <span>{rupees(item.line_total)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex items-end justify-between border-t-2 border-black pt-3 lg:mt-5 lg:pt-4">
            <span className="text-lg font-bold">Total</span>
            <span className="display text-[2.5rem] lg:text-[3.25rem]">{rupees(preview.total)}</span>
          </p>
          <div className="mt-2 space-y-1">
            <p className="flex items-start gap-2">
              <Clock size={17} aria-hidden className="mt-0.5 shrink-0" /> Arrives in about {preview.eta_minutes} min
            </p>
            <p className="flex items-start gap-2">
              <MapPin size={17} aria-hidden className="mt-0.5 shrink-0" /> {preview.address}
            </p>
          </div>
          {preview.warnings?.map((warning: string) => (
            <p key={warning} className="mt-3 flex items-start gap-2 rounded-xl bg-warn-soft px-3 py-2 text-warn">
              <TriangleAlert size={17} aria-hidden className="mt-0.5 shrink-0" /> {toYou(warning)}
            </p>
          ))}
          <div className="mt-3.5 flex gap-2 bg-white lg:sticky lg:bottom-0 lg:mt-5 lg:flex-col lg:pt-1">
            <button
              className="btn btn-main min-h-13 whitespace-nowrap max-lg:flex-1 lg:min-h-15 lg:text-xl"
              disabled={disabled}
              onClick={onYes}
            >
              {preview.isSecond ? "Confirm again" : "Place order"}, {rupees(preview.total)}
            </button>
            <button className="btn btn-plain min-h-13 whitespace-nowrap" disabled={disabled} onClick={onChange}>
              <span>
                Change<span className="max-lg:sr-only"> something</span>
              </span>
            </button>
          </div>
        </div>
      </div>
    </Stage>
  );
}
