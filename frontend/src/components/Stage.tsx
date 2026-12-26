import type { ReactNode } from "react";
import { lookOf } from "@/lib/looks";
import { DishCutout } from "./DishPhoto";

/** The food side of the chat, filled with the colour of one dish. */
export function Stage({ dish, label, children }: { dish: string; label?: string; children: ReactNode }) {
  return (
    <section
      aria-label={label}
      className="flex min-h-full flex-col px-4 pt-3 pb-3 transition-colors duration-500 lg:h-full lg:min-h-fit lg:px-10 lg:pt-16 lg:pb-5 xl:pt-5"
      style={{ backgroundColor: lookOf(dish).colour }}
    >
      {children}
    </section>
  );
}

/** Short words are set wide and long ones narrow, so all of them fill the stage. */
const letters = (word: string) =>
  word.length <= 4 ? { fontStretch: "125%", width: 0.88 } : { fontStretch: "75%", width: 0.46 };

/** One huge word with the dish in front of it. Both are as large as the place allows. */
export function Showpiece({
  dish,
  word = lookOf(dish).word,
  className = "",
}: {
  dish: string;
  word?: string;
  className?: string;
}) {
  const { fontStretch, width } = letters(word);
  return (
    <div aria-hidden className={`@container-size relative ${className}`}>
      <span
        className="display absolute inset-0 flex items-center justify-center whitespace-nowrap text-white"
        style={{ fontStretch, fontSize: `min(${100 / (word.length * width)}cqw, 120cqh)` }}
      >
        {word}
      </span>
      <DishCutout
        key={dish}
        name={dish}
        sizes="(min-width: 1024px) 640px, 320px"
        className="mx-auto h-full w-[min(62%,150cqh)] animate-serve drop-shadow-[0_1.5rem_1.25rem_rgb(0_0_0/0.3)]"
      />
    </div>
  );
}
