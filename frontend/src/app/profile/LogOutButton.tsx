"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

export function LogOutButton() {
  const router = useRouter();
  async function logOut() {
    await api("/auth/logout", { method: "POST" }).catch(() => {});
    router.replace("/login");
    router.refresh();
  }
  return (
    <button className="btn btn-plain" onClick={logOut}>
      <LogOut size={17} aria-hidden /> Log out
    </button>
  );
}
