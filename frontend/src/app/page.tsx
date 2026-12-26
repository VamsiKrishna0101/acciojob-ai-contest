import { redirect } from "next/navigation";
import { Chat } from "@/components/Chat";
import { TopBar } from "@/components/TopBar";
import { isLoggedIn } from "@/lib/session";

export default async function HomePage() {
  if (!(await isLoggedIn())) redirect("/login");
  return (
    <div className="flex h-dvh flex-col">
      <TopBar />
      <Chat />
    </div>
  );
}
