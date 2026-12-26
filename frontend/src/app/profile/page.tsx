import { AppFrame } from "@/components/AppFrame";
import { ProfileForm } from "./ProfileForm";

export default function ProfilePage() {
  return (
    <AppFrame>
      <main className="mx-auto w-full max-w-xl px-5 py-10">
        <h1 className="text-5xl">Your profile</h1>
        <p className="mt-2">Genie follows this on every order, in this app and in any app you connect.</p>
        <ProfileForm />
      </main>
    </AppFrame>
  );
}
