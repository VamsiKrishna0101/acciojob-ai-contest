import type { Metadata } from "next";
import { AppFrame } from "@/components/AppFrame";
import { LogOutButton } from "./LogOutButton";
import { ProfileForm } from "./ProfileForm";

export const metadata: Metadata = { title: "Profile | Genie by Twiggy" };

export default function ProfilePage() {
  return (
    <AppFrame>
      <main className="mx-auto w-full max-w-4xl px-4 py-7 sm:px-8">
        <div className="flex items-center justify-between gap-4">
          <h1 className="display text-[2.25rem] sm:text-[2.75rem]">Your profile</h1>
          <LogOutButton />
        </div>
        <p className="mt-1.5 text-muted">Genie follows this on every order, here and in any app you connect.</p>
        <ProfileForm />
      </main>
    </AppFrame>
  );
}
