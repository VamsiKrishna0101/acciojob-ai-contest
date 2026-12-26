import type { ReactNode } from "react";
import { rupees } from "@/lib/api";
import type { VegType } from "@/lib/types";
import { DishPhoto } from "./DishPhoto";
import { VegMark } from "./VegMark";

/** Photo, name and price of a dish. `action` sits on the corner of the photo. */
export function DishCard({
  name,
  price,
  vegType,
  detail,
  action,
}: {
  name: string;
  price: number;
  vegType: VegType;
  detail?: string;
  action?: ReactNode;
}) {
  return (
    <span className="block">
      <span className="relative block">
        <DishPhoto
          name={name}
          sizes="(min-width: 640px) 240px, 45vw"
          className="aspect-4/3 w-full rounded-xl ring-brand ring-offset-2 group-hover:ring-2"
        />
        {action}
      </span>
      <span className="mt-2.5 block leading-snug font-medium">
        <span className="mr-1.5 inline-block align-[-0.1em]">
          <VegMark type={vegType} size={13} />
        </span>
        {name}
      </span>
      <span className="mt-0.5 block font-semibold">{rupees(price)}</span>
      {detail && <span className="block text-[0.8125rem] text-muted">{detail}</span>}
    </span>
  );
}
