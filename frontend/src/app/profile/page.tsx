import { redirect } from "next/navigation";
import { TopBar } from "@/components/TopBar";
import { isLoggedIn } from "@/lib/session";
import { ProfileForm } from "./ProfileForm";

export default async function ProfilePage() {
  if (!(await isLoggedIn())) redirect("/login");
  return (
    <>
      <TopBar />
      <main className="mx-auto max-w-xl px-5 py-10">
        <h1 className="text-5xl">Your profile</h1>
        <p className="mt-2">Genie follows this on every order, in this app and in any app you connect.</p>
        <ProfileForm />
      </main>
    </>
  );
}
