import Link from "next/link";
import { redirect } from "next/navigation";
import { DishCutout } from "@/components/DishPhoto";
import { Logo, LogoMark } from "@/components/Logo";
import { isLoggedIn } from "@/lib/session";
import { LoginForm } from "./LoginForm";

export default async function LoginPage() {
  if (await isLoggedIn()) redirect("/");
  return (
    <main className="lg:grid lg:min-h-dvh lg:grid-cols-[minmax(0,1fr)_27rem] 2xl:grid-cols-[minmax(0,1fr)_32rem]">
      <section className="relative overflow-hidden bg-haldi px-4 pt-4 pb-40 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:px-10 lg:pt-6 lg:pb-9">
        <Logo />
        <h1 className="display relative z-10 mt-5 text-[min(24vw,9rem)] leading-[0.8] lg:mt-[4.5vh] lg:text-[min(17.5vw,36vh)]">
          Say it.
          <br />
          Eat it.
        </h1>
        {/* In front of the letters. */}
        <DishCutout
          name="Veg Hakka Noodles"
          sizes="(min-width: 1024px) 700px, 280px"
          className="absolute! -right-[12vw] -bottom-10 z-20 h-60 w-[78vw] animate-serve drop-shadow-[0_2rem_1.5rem_rgb(0_0_0/0.3)] lg:-right-[7vw] lg:-bottom-[9vh] lg:aspect-[8/7] lg:h-auto lg:w-[39vw]"
        />
        <Example />
      </section>
      <div className="mx-auto flex w-full max-w-lg flex-col justify-between gap-8 px-4 py-6 lg:px-10 lg:py-9">
        <div className="lg:my-auto">
          <p className="mb-6 text-xl leading-snug font-semibold">
            Genie knows your diet, your allergies and your budget. It shows you the bill and waits for your yes.
          </p>
          <LoginForm />
        </div>
        <p className="text-sm text-muted">
          No real food or money is involved.{" "}
          <Link href="/credits" className="link-inline">
            Photo credits
          </Link>
        </p>
      </div>
    </main>
  );
}

/** What a chat with Genie looks like. */
function Example() {
  return (
    <figure className="relative z-30 mt-auto hidden w-[21rem] text-lg leading-snug lg:block [@media(max-height:600px)]:hidden">
      <blockquote className="w-fit rounded-3xl rounded-bl-md bg-black px-5 py-3 text-white">
        Kuch teekha, 300 ke andar
      </blockquote>
      <figcaption className="mt-2.5 ml-6 flex gap-3 rounded-3xl rounded-br-md bg-white px-5 py-3">
        <span className="flex-1">Hakka noodles, ₹272, 19 minutes away. Order kar doon?</span>
        <LogoMark size={28} />
      </figcaption>
    </figure>
  );
}
