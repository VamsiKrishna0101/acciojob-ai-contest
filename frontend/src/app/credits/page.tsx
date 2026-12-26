import type { Metadata } from "next";
import Link from "next/link";
import { DishPhoto } from "@/components/DishPhoto";
import { Logo } from "@/components/Logo";
import credits from "./credits.json";

export const metadata: Metadata = { title: "Photo credits | Genie by Twiggy" };

/** The licence of the photos asks to name who made them. */
export default function CreditsPage() {
  return (
    <main className="mx-auto max-w-[88rem] px-4 py-4 lg:px-10">
      <Link href="/" aria-label="Genie by Twiggy" className="inline-block rounded-lg">
        <Logo />
      </Link>
      <h1 className="mt-6 display text-[3.25rem] sm:text-[clamp(4rem,8vw,8rem)]">Photo credits</h1>
      <p className="mt-3 max-w-2xl lg:text-lg">
        The photos show what a dish is like, not the exact plate from a kitchen. They come from Flickr through the Open
        Images dataset, were cut out of their background and lit better, and some were put on a plate. They are used
        under the{" "}
        <a href="https://creativecommons.org/licenses/by/2.0/" className="link-inline">
          Creative Commons BY 2.0 licence
        </a>
        .
      </p>
      <ul className="mt-8 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {credits.map(({ dish, title, author, page }) => (
          <li key={page} className="flex items-center gap-3">
            <DishPhoto name={dish} sizes="64px" className="size-20 rounded-2xl" />
            <span className="min-w-0 leading-snug">
              <span className="block font-semibold">{dish}</span>
              <span className="block text-sm break-words text-muted">
                <a href={page} className="link-inline">
                  {title}
                </a>{" "}
                by {author}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </main>
  );
}
