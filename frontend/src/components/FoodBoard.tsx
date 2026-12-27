import { useEffect, useRef, type ReactNode } from "react";
import type { Board, DishBoard } from "@/lib/board";
import type { BoardDish } from "@/lib/dishes";
import { allergenWords, askForPreview, DIETS, type Cart, type Order, type Profile } from "@/lib/types";
import { useAddDish } from "@/lib/useAddDish";
import { DishStage, DishStageLoading } from "./DishStage";
import { OrderCheck } from "./OrderCheck";
import { OrderLive } from "./OrderLive";
import { Stage } from "./Stage";

/** The food of the chat: dishes, then the order to check, then the order on its way. */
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
        <Stage dish={cart.items[0]!.name}>
          <div className="my-auto py-6">
            <h1 className="display text-[2.5rem] lg:text-[clamp(4rem,8.4vw,9rem)]">Your cart changed</h1>
            <p className="mt-2 font-medium lg:mt-5 lg:text-xl">Have another look before Genie orders it.</p>
            <button
              className="btn btn-main mt-4 lg:mt-7 lg:min-h-15 lg:px-9 lg:text-xl"
              disabled={busy}
              onClick={() => onSay(askForPreview(cart))}
            >
              Review again
            </button>
          </div>
        </Stage>
      );
    }
    if (board.kind === "order" && !order) return <DishStageLoading />; // On its way here.
    if (order) return <OrderLive order={order} disabled={busy} onCancel={() => onSay("Cancel my order")} />;

    const found: DishBoard = board.kind === "dishes" ? board : { kind: "dishes", title: greeting, dishes: popular };
    if (found.loading) return <DishStageLoading title={found.title} />;
    if (found.dishes.length === 0) {
      return (
        <div className="flex min-h-full flex-col justify-center bg-page px-4 py-10 lg:px-10">
          <h1 className="display text-[2.5rem] lg:text-[5rem]">{found.title}</h1>
          <p className="mt-3 lg:text-lg">Nothing here is open now and fits your diet and allergies.</p>
        </div>
      );
    }
    return (
      <DishStage
        key={found.title} // Something new starts with its first dish.
        title={found.title}
        note={found.note}
        rules={rulesOf(profile)}
        dishes={found.dishes}
        inCart={(dish) => cart.items.find((line) => line.dishId === dish.id)?.quantity}
        isDisabled={(dish) => busy || adding === dish.id}
        onAdd={add}
      />
    );
  }

  return (
    <div ref={scroller} className="relative lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
      {view()}
      {messages}
    </div>
  );
}

/** What every dish on the stage has passed. */
function rulesOf(profile: Profile): string[] {
  const avoided = allergenWords(profile.allergens);
  return [
    profile.diet !== "nonveg" && DIETS.find(({ value }) => value === profile.diet)!.label,
    avoided && `No ${avoided}`,
    "Open now",
  ].filter((rule) => typeof rule === "string" && rule !== "") as string[];
}
