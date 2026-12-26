import type { Metadata } from "next";
import { Suspense } from "react";
import { AppFrame } from "@/components/AppFrame";
import { RestaurantList } from "./RestaurantList";

export const metadata: Metadata = { title: "Restaurants | Genie by Twiggy" };

export default function RestaurantsPage() {
  return (
    <AppFrame>
      <Suspense>
        <RestaurantList />
      </Suspense>
    </AppFrame>
  );
}
