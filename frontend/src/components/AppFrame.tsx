import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { isLoggedIn } from "@/lib/session";
import { TabBar, TopBar } from "./Navigation";

/** The frame around every page that needs a login. The middle scrolls, the navigation stays. */
export async function AppFrame({ ownTopBar = false, children }: { ownTopBar?: boolean; children: ReactNode }) {
  if (!(await isLoggedIn())) redirect("/login");
  return (
    <div className="flex h-dvh flex-col">
      {!ownTopBar && <TopBar />}
      <div className="relative flex min-h-0 flex-1 flex-col overflow-y-auto">{children}</div>
      <TabBar />
    </div>
  );
}
