import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { isLoggedIn } from "@/lib/session";
import { PhoneBar, Sidebar, TabBar } from "./Navigation";

/** The frame around every page that needs a login. The middle scrolls, the navigation stays. */
export async function AppFrame({ children }: { children: ReactNode }) {
  if (!(await isLoggedIn())) redirect("/login");
  return (
    <div className="flex h-dvh">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <PhoneBar />
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">{children}</div>
        <TabBar />
      </div>
    </div>
  );
}
