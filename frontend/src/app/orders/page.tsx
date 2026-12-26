import type { Metadata } from "next";
import { AppFrame } from "@/components/AppFrame";
import { OrderList } from "./OrderList";

export const metadata: Metadata = { title: "Your orders | Genie by Twiggy" };

export default function OrdersPage() {
  return (
    <AppFrame>
      <OrderList />
    </AppFrame>
  );
}
