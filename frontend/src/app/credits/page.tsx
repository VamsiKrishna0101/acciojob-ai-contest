import type { Metadata } from "next";
import Link from "next/link";
import { DishPhoto } from "@/components/DishPhoto";
import { Logo } from "@/components/Logo";
import credits from "./credits.json";

export const metadata: Metadata = { title: "Photo credits | Genie by Twiggy" };

/** The licence of the photos asks to name who made them. */
export default function CreditsPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-7 sm:px-8">
      <Link href="/" aria-label="Genie by Twiggy" className="inline-block rounded-lg">
        <Logo />
      </Link>
      <h1 className="mt-8 display text-[2.75rem]">Photo credits</h1>
      <p className="mt-2 max-w-2xl text-muted">
        The photos show what a dish is like, not the exact plate from a kitchen. They come from Flickr through the Open
        Images dataset, were cropped and had their light adjusted, and are used under the{" "}
        <a href="https://creativecommons.org/licenses/by/2.0/" className="link-inline">
          Creative Commons BY 2.0 licence
        </a>
        .
      </p>
      <ul className="mt-8 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
        {credits.map(({ dish, title, author, page }) => (
          <li key={dish} className="flex items-center gap-3">
            <DishPhoto name={dish} sizes="64px" className="size-16 rounded-lg" />
            <span className="min-w-0 leading-snug">
              <span className="block font-medium">{dish}</span>
              <span className="block text-[0.8125rem] break-words text-muted">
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
