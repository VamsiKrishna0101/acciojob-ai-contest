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
        <DishPhoto name={name} sizes="(min-width: 640px) 240px, 45vw" className="aspect-6/5 w-full rounded-2xl" />
        {action}
      </span>
      <span className="mt-2 block leading-tight font-semibold">
        <span className="mr-1.5 inline-block align-[-0.1em]">
          <VegMark type={vegType} size={13} />
        </span>
        {name}
      </span>
      <span className="mt-0.5 block">{rupees(price)}</span>
      {detail && <span className="block text-sm text-muted">{detail}</span>}
    </span>
  );
}
