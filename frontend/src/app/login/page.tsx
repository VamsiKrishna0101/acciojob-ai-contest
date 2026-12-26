import { redirect } from "next/navigation";
import { DishArt } from "@/components/DishArt";
import { VegMark } from "@/components/VegMark";
import { isLoggedIn } from "@/lib/session";
import { LoginForm } from "./LoginForm";

export default async function LoginPage() {
  if (await isLoggedIn()) redirect("/");
  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <section className="overflow-hidden bg-leaf text-white">
        <div aria-hidden className="h-5 border-b-4 border-leaf-dark bg-steel-line" />
        <div className="mx-auto flex max-w-xl flex-col px-6 pb-10 sm:px-10 lg:min-h-[calc(100dvh-1.25rem)]">
          <ExampleTicket />
          {/* Plates on their way out of the kitchen, past the edge of the panel. */}
          <div aria-hidden className="mt-4 -mr-72 flex animate-plates-in gap-3 lg:mt-auto">
            {["Mysore Masala Dosa", "Hyderabadi Chicken Biryani", "Dal Makhani", "Gulab Jamun"].map((dish) => (
              <DishArt key={dish} name={dish} className="size-24 sm:size-44 lg:size-[min(27vh,14rem)]" />
            ))}
          </div>
          <h1 className="mt-4 text-5xl sm:mt-6 sm:text-8xl">Say it. Genie orders it.</h1>
          <p className="mt-4 max-w-md text-lg text-leaf-soft">
            Genie by Twiggy knows your diet, your allergies and your budget. It shows you the bill and waits for your
            yes.
          </p>
        </div>
      </section>
      <div className="flex items-start justify-center px-6 py-10 sm:px-10 lg:items-center">
        <LoginForm />
      </div>
    </main>
  );
}

/** What Genie does, shown the way a kitchen would write it down. */
function ExampleTicket() {
  return (
    <figure className="ticket-paper w-full max-w-sm origin-top animate-ticket-drop px-6 pt-6 text-kokum">
      <blockquote className="font-sign text-3xl leading-tight font-semibold">
        “Kuch teekha under 300, no peanuts, jaldi”
      </blockquote>
      <figcaption className="mt-4 border-t border-dashed border-steel-line pt-3">
        <span className="flex items-center gap-2">
          <VegMark type="veg" />
          <span className="flex-1 font-semibold">Mysore Masala Dosa</span>
          <span className="font-sign text-2xl font-semibold">₹272</span>
        </span>
        <span className="mt-1 block text-kokum-soft">Sweet Corner 85, 19 min, no peanuts</span>
        <span className="mt-3 inline-block -rotate-3 rounded border-[3px] border-leaf px-2 pt-1 font-sign text-xl leading-none font-semibold text-leaf">
          Waiting for your yes
        </span>
      </figcaption>
    </figure>
  );
}
