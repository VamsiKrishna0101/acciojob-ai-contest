import { Clock, MapPin, TriangleAlert } from "lucide-react";
import { rupees, toYou } from "@/lib/api";
import type { pendingPreview } from "@/lib/types";
import { DishPhoto } from "./DishPhoto";

/** The bill, before anything is ordered. The buttons send a normal chat message. */
export function ConfirmCard({
  preview,
  disabled,
  onYes,
  onChange,
}: {
  preview: NonNullable<ReturnType<typeof pendingPreview>>;
  disabled: boolean;
  onYes: () => void;
  onChange: () => void;
}) {
  return (
    <section
      aria-label="Order preview"
      className="max-w-lg overflow-hidden rounded-2xl border border-line bg-white shadow-float sm:ml-11"
    >
      <div className="p-5">
        <h2 className="display text-[1.625rem]">{preview.isSecond ? "One more check" : preview.restaurant.name}</h2>
        <p className="text-muted">
          {preview.isSecond
            ? "This order is above ₹2,000. Nothing has been ordered yet, so please confirm it again."
            : "Nothing is ordered until you say yes."}
        </p>
        <ul className="mt-4 space-y-3">
          {preview.items.map((item: any) => (
            <li key={item.dish_id} className="flex items-center gap-3">
              <DishPhoto name={item.name} sizes="56px" className="size-14 rounded-lg" />
              <span className="flex-1 leading-snug font-medium">
                {item.quantity} × {item.name}
              </span>
              <span>{rupees(item.line_total)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 flex items-baseline justify-between border-t border-line pt-4 font-semibold">
          <span>Total</span>
          <span className="text-xl">{rupees(preview.total)}</span>
        </p>
        <div className="mt-3 space-y-1.5 text-muted">
          <p className="flex items-start gap-2">
            <MapPin size={16} aria-hidden className="mt-1 shrink-0" /> {preview.address}
          </p>
          <p className="flex items-start gap-2">
            <Clock size={16} aria-hidden className="mt-1 shrink-0" /> Arrives in about {preview.eta_minutes} min
          </p>
        </div>
        {preview.warnings?.map((warning: string) => (
          <p key={warning} className="mt-3 flex items-start gap-2 rounded-lg bg-warn-soft px-3 py-2 text-warn">
            <TriangleAlert size={16} aria-hidden className="mt-1 shrink-0" /> {toYou(warning)}
          </p>
        ))}
      </div>
      <div className="flex flex-wrap gap-2 border-t border-line bg-page px-5 py-4">
        <button className="btn btn-main flex-1 whitespace-nowrap" disabled={disabled} onClick={onYes}>
          {preview.isSecond ? "Confirm again" : "Place order"}, {rupees(preview.total)}
        </button>
        <button className="btn btn-plain flex-1 whitespace-nowrap" disabled={disabled} onClick={onChange}>
          Change something
        </button>
      </div>
    </section>
  );
}
