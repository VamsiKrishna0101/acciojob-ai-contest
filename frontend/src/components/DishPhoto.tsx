import Image from "next/image";
import { splitSize } from "@/lib/dishes";
import { lookOf } from "@/lib/looks";

/** The dish without its background: "Veg Thali (Coastal)" is in public/cutouts/veg-thali-coastal.webp. */
const photoOf = (dish: string) =>
  `/cutouts/${splitSize(dish)
    .base.toLowerCase()
    .replace(/[^a-z]+/g, "-")
    .replace(/^-|-$/g, "")}.webp`;

/** Only the dish. The name is always written next to it, so it has no text of its own. */
export function DishCutout({ name, sizes, className = "" }: { name: string; sizes: string; className?: string }) {
  return (
    <span className={`relative block shrink-0 ${className}`}>
      <Image src={photoOf(name)} alt="" fill sizes={sizes} className="object-contain" />
    </span>
  );
}

/** The dish on a tile in its own colour. */
export function DishPhoto({ name, sizes, className = "" }: { name: string; sizes: string; className?: string }) {
  return (
    <span
      className={`relative block shrink-0 overflow-hidden ${className}`}
      style={{ backgroundColor: lookOf(name).colour }}
    >
      <Image src={photoOf(name)} alt="" fill sizes={sizes} className="object-contain p-[7%]" />
    </span>
  );
}
