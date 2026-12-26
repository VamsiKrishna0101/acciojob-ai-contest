import { MapPin, TriangleAlert } from "lucide-react";
import { rupees, toYou } from "@/lib/api";
import type { pendingPreview } from "@/lib/types";
import { DishArt } from "./DishArt";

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
    <section aria-label="Order preview" className="mt-3 max-w-md rounded-lg border-2 border-leaf bg-white p-4">
      <h2 className="text-2xl">{preview.isSecond ? "One more check" : preview.restaurant.name}</h2>
      {preview.isSecond && (
        <p className="mt-1 text-[0.95rem]">
          This order is above ₹2,000. Nothing has been ordered yet, so please confirm it again.
        </p>
      )}
      <ul className="mt-2 space-y-2">
        {preview.items.map((item: any) => (
          <li key={item.dish_id} className="flex items-center gap-3">
            <DishArt name={item.name} className="size-13" />
            <span className="flex-1">
              {item.quantity} × {item.name}
            </span>
            <span className="tabular-nums">{rupees(item.line_total)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 flex items-start gap-1.5 text-[0.95rem] text-kokum-soft">
        <MapPin size={16} aria-hidden className="mt-1 shrink-0" />
        {preview.address}, in about {preview.eta_minutes} min
      </p>
      {preview.warnings?.map((warning: string) => (
        <p
          key={warning}
          className="mt-2 flex items-start gap-1.5 rounded-md bg-haldi-soft px-2.5 py-1.5 text-[0.95rem]"
        >
          <TriangleAlert size={16} aria-hidden className="mt-1 shrink-0" />
          {toYou(warning)}
        </p>
      ))}
      <div className="mt-3 flex flex-wrap gap-2">
        <button className="btn btn-main" disabled={disabled} onClick={onYes}>
          {preview.isSecond ? "Confirm again" : "Place order"}, {rupees(preview.total)}
        </button>
        <button className="btn btn-plain" disabled={disabled} onClick={onChange}>
          Change something
        </button>
      </div>
    </section>
  );
}
