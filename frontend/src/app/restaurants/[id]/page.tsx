import type { Metadata } from "next";
import { AppFrame } from "@/components/AppFrame";
import { RestaurantMenu } from "./RestaurantMenu";

export const metadata: Metadata = { title: "Menu | Genie by Twiggy" };

export default async function MenuPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <AppFrame>
      <RestaurantMenu id={(await params).id} />
    </AppFrame>
  );
}
