import type { Metadata } from "next";
import { GuestOrder } from "./GuestOrder";

export const metadata: Metadata = { title: "Add your dishes | Twiggy", robots: { index: false } };

export default async function GroupPage({ params }: { params: Promise<{ code: string }> }) {
  return <GuestOrder code={(await params).code} />;
}
