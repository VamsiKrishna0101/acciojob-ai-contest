import Link from "next/link";
import { redirect } from "next/navigation";
import { DishPhoto } from "@/components/DishPhoto";
import { Logo, LogoMark } from "@/components/Logo";
import { isLoggedIn } from "@/lib/session";
import { LoginForm } from "./LoginForm";

const WALL = [
  ["Mysore Masala Dosa", "Hyderabadi Chicken Biryani", "Quinoa Salad", "Gulab Jamun"],
  ["Paneer Butter Masala", "Lemon Rice", "Kung Pao Chicken", "Bhel Puri"],
  ["Aloo Paratha", "Crab Masala", "Kadai Paneer", "Grilled Chicken Bowl"],
];

export default async function LoginPage() {
  if (await isLoggedIn()) redirect("/");
  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[minmax(28rem,2fr)_3fr]">
      <main className="mx-auto flex w-full max-w-md flex-col px-5 py-7 lg:px-0">
        <Logo />
        <PhotoStrip />
        <div className="my-auto py-8 lg:py-12">
          <h1 className="display text-[3.25rem] sm:text-[4.25rem]">Say it. Genie orders it.</h1>
          <p className="mt-4 text-base text-muted">
            Genie knows your diet, your allergies and your budget. It shows you the bill and waits for your yes.
          </p>
          <LoginForm />
        </div>
        <p className="text-[0.8125rem] text-muted">
          No real food or money is involved.{" "}
          <Link href="/credits" className="link-inline">
            Photo credits
          </Link>
        </p>
      </main>
      <PhotoWall />
    </div>
  );
}

/** Dishes from the menus, with an example of what Genie does. */
function PhotoWall() {
  return (
    <aside aria-label="An example order" className="sticky top-0 hidden h-dvh overflow-hidden bg-deep lg:block">
      <div aria-hidden className="absolute -inset-y-24 right-0 left-0 grid grid-cols-3 gap-4 px-4">
        {WALL.map((column, index) => (
          <div key={index} className={index === 1 ? "animate-settle-down pt-24" : "animate-settle-up"}>
            {column.map((dish) => (
              <DishPhoto key={dish} name={dish} sizes="22vw" className="mb-4 aspect-square w-full rounded-2xl" />
            ))}
          </div>
        ))}
      </div>
      <figure className="absolute bottom-10 left-1/2 w-[min(27rem,86%)] -translate-x-1/2 rounded-2xl bg-white p-5 shadow-[0_24px_64px_-12px_rgb(43_8_21/0.55)]">
        <blockquote className="ml-auto w-fit rounded-2xl rounded-br-md bg-ink px-4 py-2.5 text-white">
          Kuch teekha under 300, no peanuts, jaldi
        </blockquote>
        <figcaption className="mt-4 flex gap-3">
          <LogoMark />
          <div className="flex-1">
            <p className="pt-1">Spicy, peanut free and 19 minutes away. Shall I order it?</p>
            <div className="mt-3 flex items-center gap-3 border-t border-line pt-3">
              <DishPhoto name="Mysore Masala Dosa" sizes="48px" className="size-12 rounded-lg" />
              <span className="flex-1 font-semibold">Mysore Masala Dosa</span>
              <span className="text-lg font-semibold">₹272</span>
            </div>
          </div>
        </figcaption>
      </figure>
    </aside>
  );
}

/** The same idea in little space, for phones. */
function PhotoStrip() {
  return (
    <div aria-hidden className="mt-6 grid h-32 grid-cols-3 gap-2 sm:h-44 lg:hidden">
      {["Mysore Masala Dosa", "Lemon Rice", "Paneer Butter Masala"].map((dish) => (
        <DishPhoto key={dish} name={dish} sizes="33vw" className="h-full rounded-xl" />
      ))}
    </div>
  );
}
