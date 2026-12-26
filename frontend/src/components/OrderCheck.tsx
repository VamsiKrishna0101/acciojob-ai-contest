import { Clock, MapPin, TriangleAlert } from "lucide-react";
import { rupees, toYou } from "@/lib/api";
import type { Preview } from "@/lib/types";
import { DishPhoto } from "./DishPhoto";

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
  return (
    <section
      aria-label="Order preview"
      className="lg:pt-6 xl:grid xl:grid-cols-[1fr_18rem] xl:gap-10 min-[90rem]:grid-cols-[1fr_24rem] 2xl:grid-cols-[1fr_27rem] 2xl:gap-14"
    >
      <div>
        <h1 className="display text-[1.875rem] lg:text-[2.75rem] 2xl:text-[3.25rem]">
          {preview.isSecond ? "One more check" : "Ready to order?"}
        </h1>
        <p className="mt-1 text-muted lg:mt-3 lg:text-lg">
          {preview.isSecond
            ? "This order is above ₹2,000. Nothing has been ordered yet, so please confirm it again."
            : `From ${preview.restaurant.name}. Nothing is ordered until you say yes.`}
        </p>
        <ul className="mt-4 space-y-3 lg:mt-7">
          {preview.items.map((item: any) => (
            <li key={item.dish_id} className="flex items-center gap-4">
              <DishPhoto name={item.name} sizes="56px" className="size-12 rounded-lg lg:size-14" />
              <span className="flex-1 leading-snug font-medium lg:text-lg">
                {item.quantity} × {item.name}
              </span>
              <span className="lg:text-lg">{rupees(item.line_total)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 flex items-baseline justify-between border-t border-line pt-4 text-lg font-semibold">
          <span>Total</span>
          <span className="text-2xl">{rupees(preview.total)}</span>
        </p>
        <div className="mt-2 space-y-1.5 text-muted lg:mt-3">
          <p className="flex items-start gap-2">
            <Clock size={16} aria-hidden className="mt-1 shrink-0" /> Arrives in about {preview.eta_minutes} min
          </p>
          <p className="flex items-start gap-2">
            <MapPin size={16} aria-hidden className="mt-1 shrink-0" /> {preview.address}
          </p>
        </div>
        {preview.warnings?.map((warning: string) => (
          <p key={warning} className="mt-3 flex items-start gap-2 rounded-lg bg-warn-soft px-3 py-2 text-warn">
            <TriangleAlert size={16} aria-hidden className="mt-1 shrink-0" /> {toYou(warning)}
          </p>
        ))}
        <div className="sticky -bottom-4 mt-5 flex gap-2 bg-white py-2 lg:-bottom-8 lg:mt-7 lg:py-3">
          <button
            className="btn btn-main whitespace-nowrap max-lg:flex-1 lg:min-h-13 lg:px-8 lg:text-base"
            disabled={disabled}
            onClick={onYes}
          >
            {preview.isSecond ? "Confirm again" : "Place order"}, {rupees(preview.total)}
          </button>
          <button
            className="btn btn-plain whitespace-nowrap lg:min-h-13 lg:px-6 lg:text-base"
            disabled={disabled}
            onClick={onChange}
          >
            <span>
              Change<span className="max-[25rem]:sr-only"> something</span>
            </span>
          </button>
        </div>
      </div>
      <DishPhoto
        name={preview.items[0].name}
        sizes="432px"
        className="aspect-square w-full self-start rounded-2xl max-xl:hidden"
      />
    </section>
  );
}
