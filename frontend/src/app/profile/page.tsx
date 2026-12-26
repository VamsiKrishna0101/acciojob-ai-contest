import type { Metadata } from "next";
import { AppFrame } from "@/components/AppFrame";
import { LogOutButton } from "./LogOutButton";
import { ProfileForm } from "./ProfileForm";

export const metadata: Metadata = { title: "Profile | Genie by Twiggy" };

export default function ProfilePage() {
  return (
    <AppFrame>
      <main className="mx-auto w-full max-w-5xl px-4 pt-3 pb-10 lg:px-10 lg:pt-5">
        <div className="flex items-center justify-between gap-4">
          <h1 className="display text-[3.25rem] sm:text-[clamp(4rem,8vw,8rem)]">Your profile</h1>
          <LogOutButton />
        </div>
        <p className="mt-2 lg:text-lg">Genie follows this on every order, here and in any app you connect.</p>
        <ProfileForm />
      </main>
    </AppFrame>
  );
}
