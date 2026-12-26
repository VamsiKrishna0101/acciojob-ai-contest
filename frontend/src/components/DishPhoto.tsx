import Image from "next/image";
import { splitSize } from "@/lib/dishes";

/** "Veg Thali (Coastal)" is in public/dishes/veg-thali-coastal.webp. */
export const photoOf = (dish: string) =>
  `/dishes/${splitSize(dish)
    .base.toLowerCase()
    .replace(/[^a-z]+/g, "-")
    .replace(/^-|-$/g, "")}.webp`;

/** A photo of the dish. The name is always written next to it, so it has no text of its own. */
export function DishPhoto({ name, sizes, className = "" }: { name: string; sizes: string; className?: string }) {
  return (
    <span className={`relative block shrink-0 overflow-hidden bg-line ${className}`}>
      <Image src={photoOf(name)} alt="" fill sizes={sizes} className="object-cover" />
    </span>
  );
}
