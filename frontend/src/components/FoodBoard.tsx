import { Check } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import type { Board, BoardDish, DishBoard } from "@/lib/board";
import { allergenWords, askForPreview, DIETS, type Cart, type Order, type Profile } from "@/lib/types";
import { useAddDish } from "@/lib/useAddDish";
import { DishGrid, DishGridLoading } from "./DishGrid";
import { OrderCheck } from "./OrderCheck";
import { OrderLive } from "./OrderLive";

/** The food side of the chat: dishes, then the order to check, then the order on its way. */
export function FoodBoard({
  board,
  isStale,
  greeting,
  popular,
  profile,
  cart,
  onCart,
  orders,
  busy,
  onSay,
  onType,
}: {
  board: Board;
  /** The cart is no longer what the preview shows. */
  isStale: boolean;
  greeting: string;
  popular: BoardDish[];
  profile: Profile;
  cart: Cart;
  onCart: (cart: Cart) => void;
  orders: Order[];
  busy: boolean;
  onSay: (text: string) => void;
  onType: () => void;
}) {
  const { add, adding, messages } = useAddDish(onCart);
  const order = board.kind === "order" && orders.find(({ id }) => id === board.orderId);

  // Something new starts at the top.
  const scroller = useRef<HTMLDivElement>(null);
  const topic = board.kind === "dishes" ? board.title : board.kind;
  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = 0;
  }, [topic]);

  function view(): ReactNode {
    if (board.kind === "check" && !isStale) {
      return (
        <OrderCheck
          preview={board.preview}
          disabled={busy}
          onYes={() => onSay("Yes, place it")} // Short, so Genie keeps the language of the chat.
          onChange={onType}
        />
      );
    }
    if (isStale && cart.items.length > 0) {
      return (
        <div className="lg:pt-6">
          <h1 className="display text-[1.875rem] lg:text-[2.75rem] 2xl:text-[3.25rem]">Your cart changed</h1>
          <p className="mt-1 text-muted lg:mt-3 lg:text-lg">Have another look before Genie orders it.</p>
          <button className="btn btn-main mt-5" disabled={busy} onClick={() => onSay(askForPreview(cart))}>
            Review again
          </button>
        </div>
      );
    }
    if (board.kind === "order" && !order) return <div className="skeleton h-72 lg:mt-6" />; // On its way here.
    if (order) return <OrderLive order={order} disabled={busy} onCancel={() => onSay("Cancel my order")} />;

    const found: DishBoard = board.kind === "dishes" ? board : { kind: "dishes", title: greeting, dishes: popular };
    return (
      <>
        <h1 className="display text-[1.875rem] lg:text-[2.5rem]">{found.title}</h1>
        {found.note && <p className="mt-1.5 text-base">{found.note}</p>}
        <Rules profile={profile} />
        <div className="mt-3.5 lg:mt-4.5">
          {found.loading ? (
            <DishGridLoading />
          ) : found.dishes.length === 0 ? (
            <p className="text-base">Nothing here is open now and fits your diet and allergies.</p>
          ) : (
            <DishGrid
              dishes={found.dishes}
              inCart={(dish) => cart.items.find((line) => line.dishId === dish.id)?.quantity}
              isDisabled={(dish) => busy || adding === dish.id}
              onAdd={add}
            />
          )}
        </div>
        {!found.loading && (
          <Link href="/restaurants" className="link mt-6 inline-block max-lg:hidden">
            See every open restaurant
          </Link>
        )}
      </>
    );
  }

  return (
    <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto px-4 pt-4 pb-4 lg:px-8 lg:pt-2 lg:pb-8 xl:px-10">
      <div className="mx-auto max-w-6xl">{view()}</div>
      {messages}
    </div>
  );
}

/** What every dish on the board has passed. The server checks it again before the cart takes a dish. */
function Rules({ profile }: { profile: Profile }) {
  const avoided = allergenWords(profile.allergens);
  const rules = [
    profile.diet !== "nonveg" && DIETS.find(({ value }) => value === profile.diet)!.label,
    avoided && `No ${avoided}`,
  ].filter(Boolean);
  return (
    <ul aria-label="Checked for you" className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 text-muted lg:mt-2.5">
      {rules.map((rule) => (
        <li key={String(rule)} className="flex items-center gap-1.5">
          <Check size={16} strokeWidth={2.5} aria-hidden className="text-good" /> {rule}
        </li>
      ))}
      <li className="flex items-center gap-1.5 max-lg:hidden">
        <Check size={16} strokeWidth={2.5} aria-hidden className="text-good" /> Open now in {profile.city}
      </li>
    </ul>
  );
}
