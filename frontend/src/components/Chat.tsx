"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { ArrowDown, SquarePen } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { api, errorText } from "@/lib/api";
import { takeForGenie } from "@/lib/handoff";
import {
  allergenWords,
  askForPreview,
  dietWord,
  pendingPreview,
  textOf,
  toolCallsOf,
  type Cart,
  type ChatMessage,
  type Dish,
  type Order,
  type Profile,
  type SearchResult,
  type Suggestions,
} from "@/lib/types";
import { useCart } from "@/lib/useCart";
import { useVoice, type VoiceLanguage } from "@/lib/useVoice";
import { distinctDishes } from "@/lib/dishes";
import { CartButton, CartPanel } from "./CartPanel";
import { Composer } from "./Composer";
import { ConfirmCard } from "./ConfirmCard";
import { DishCard } from "./DishCard";
import { DishPicks } from "./DishPicks";
import { LogoMark } from "./Logo";
import { OrderTracker, STATUS_NEWS } from "./OrderTracker";
import { ToolTrace } from "./ToolTrace";

interface Conversation {
  conversationId: string;
  messages: ChatMessage[];
}

interface NewsItem {
  id: string;
  /** The message it appears under. Empty in a new chat. */
  after: string;
  text: string;
}

interface Start extends Conversation {
  cart: Cart;
  orders: Order[];
  profile: Profile;
  suggestions: Suggestions;
  popular: PopularDish[];
}

interface PopularDish extends Dish {
  restaurantName: string;
}

/** Loads everything once, then opens the conversation. */
export function Chat() {
  const [start, setStart] = useState<Start | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const [conversation, cart, orders, profile, suggestions, search] = await Promise.all([
        api<Conversation>("/chat"),
        api<Cart>("/cart"),
        api<Order[]>("/orders"),
        api<Profile>("/profile"),
        api<Suggestions>("/chat/suggestions"),
        api<SearchResult>("/restaurants"),
      ]);
      setStart({ ...conversation, cart, orders, profile, suggestions, popular: pickPopular(search) });
    } catch (cause) {
      setError(errorText(cause));
    }
  }, []);
  useEffect(() => void load(), [load]);

  async function startNewChat() {
    setStart(null); // Nothing can be typed into the old chat while the new one opens.
    try {
      await api("/chat/new", { method: "POST" });
    } catch (cause) {
      return setError(errorText(cause));
    }
    await load();
  }

  if (!start) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
        {error ? (
          <>
            <p role="alert">{error}</p>
            <button className="btn btn-main" onClick={load}>
              Try again
            </button>
          </>
        ) : (
          <div className="w-full max-w-3xl flex-1 space-y-6 pt-[9vh]">
            <p role="status" className="sr-only">
              Opening your chat
            </p>
            <div className="skeleton h-12 w-2/3" />
            <div className="skeleton h-16" />
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {[1, 2, 3, 4].map((card) => (
                <div key={card} className="skeleton aspect-4/3" />
              ))}
            </div>
          </div>
        )}
      </main>
    );
  }
  return <ChatRoom key={start.conversationId} start={start} onNewChat={startNewChat} />;
}

function ChatRoom({ start, onNewChat }: { start: Start; onNewChat: () => Promise<void> }) {
  const { conversationId, profile, suggestions } = start;
  const [news, setNews] = useState<NewsItem[]>([]);
  const [draft, setDraft] = useState("");
  const [language, setLanguage] = useState<VoiceLanguage>("en-IN");
  const [speaking, setSpeaking] = useState(false);
  const lastMessageId = useRef<string | undefined>(undefined);
  const cartState = useCart(start, (event) => {
    const text = event.type === "order" && STATUS_NEWS[event.status as Order["status"]];
    if (text) setNews((old) => [...old, { id: crypto.randomUUID(), after: lastMessageId.current ?? "", text }]);
  });
  const { cart, orders, refresh } = cartState;
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const cartSheet = useRef<HTMLDialogElement>(null);

  const [transport] = useState(
    () =>
      new DefaultChatTransport<ChatMessage>({
        api: "/api/chat",
        // The backend keeps the history, so only the new message is sent.
        prepareSendMessagesRequest: ({ messages }) => ({
          body: { conversationId, message: textOf(messages.at(-1)!) },
        }),
      }),
  );

  const answerAloud = useRef(false);
  const voice = useVoice((text) => {
    answerAloud.current = true; // Asked by voice, so answered by voice.
    send(text);
  });

  const { messages, setMessages, sendMessage, status, error, clearError } = useChat<ChatMessage>({
    id: conversationId,
    messages: start.messages,
    transport,
    onFinish: ({ message, isError }) => {
      void refresh();
      if (!isError && (speaking || answerAloud.current)) voice.speak(textOf(message), language);
      answerAloud.current = false;
    },
  });
  const busy = status === "submitted" || status === "streaming";
  const lastMessage = messages.at(-1);

  function send(text: string) {
    if (!text.trim() || busy) return;
    voice.hush();
    clearError();
    setDraft("");
    void sendMessage({ text: text.trim() });
  }

  async function retry() {
    const lastAsked = messages.findLast((message) => message.role === "user");
    if (!lastAsked) return;
    // If only the connection broke, the server has finished and saved the reply.
    const saved = await api<Conversation>("/chat").catch(() => null);
    const reply = saved?.messages.at(-1);
    if (saved && reply?.role === "assistant" && textOf(reply)) {
      clearError();
      setMessages(saved.messages);
    } else {
      send(textOf(lastAsked));
    }
  }

  useEffect(() => {
    lastMessageId.current = lastMessage?.id;
  });

  // Something the user asked for on another page.
  useEffect(() => {
    const text = takeForGenie();
    if (text) void sendMessage({ text });
  }, [sendMessage]);

  // Follow the conversation, unless the user scrolled up to read.
  const scroller = useRef<HTMLDivElement>(null);
  const [atBottom, setAtBottom] = useState(true);
  const toBottom = useCallback(() => {
    const element = scroller.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, []);
  const content = useRef<HTMLDivElement>(null);
  const hasMessages = messages.length > 0;
  useEffect(() => {
    if (!hasMessages || !atBottom || !content.current) return;
    const observer = new ResizeObserver(toBottom);
    observer.observe(content.current);
    return () => observer.disconnect();
  }, [hasMessages, atBottom, toBottom]);

  const preview = busy ? null : pendingPreview(lastMessage);
  const previewIsStale = preview && preview.total !== cart.total;
  const lastCalls = lastMessage ? toolCallsOf(lastMessage) : [];
  const canPick =
    !busy &&
    lastMessage?.role === "assistant" &&
    !lastCalls.some((call) => call.name === "add_to_cart" && !call.output?.error);

  // The input moves down after the first message. On a laptop the user can keep typing.
  useEffect(() => {
    if (hasMessages && window.matchMedia("(hover: hover)").matches) inputRef.current?.focus();
  }, [hasMessages]);

  const composer = (
    <Composer
      inputRef={inputRef}
      value={draft}
      onValue={setDraft}
      onSend={() => send(draft)}
      busy={busy}
      voice={voice}
      language={language}
      onLanguage={setLanguage}
      speaking={speaking}
      onSpeaking={(on) => {
        setSpeaking(on);
        if (!on) voice.hush();
      }}
    />
  );

  return (
    <div className="flex min-h-0 flex-1">
      <main className="relative flex min-w-0 flex-1 flex-col">
        {hasMessages && (
          <header className="flex h-14 shrink-0 items-center justify-between border-b border-line px-4 sm:px-6">
            <h1 className="text-base">Chat with Genie</h1>
            <button onClick={onNewChat} disabled={busy} className="btn btn-plain min-h-9 px-3 text-[0.875rem]">
              <SquarePen size={16} aria-hidden /> New chat
            </button>
          </header>
        )}
        <div
          ref={scroller}
          onScroll={({ currentTarget: el }) => setAtBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 80)}
          className="flex-1 overflow-y-auto"
        >
          <div ref={content} className={`mx-auto w-full px-4 py-7 sm:px-6 ${hasMessages ? "max-w-3xl" : "max-w-4xl"}`}>
            {!hasMessages && (
              <Welcome suggestions={suggestions} profile={profile} popular={start.popular} onPick={send}>
                {composer}
              </Welcome>
            )}

            <div className="space-y-7">
              <News items={news.filter((item) => item.after === "")} />
              {messages.map((message) => (
                <div key={message.id}>
                  {message.role === "user" ? (
                    <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-ink px-4 py-2.5 whitespace-pre-wrap text-white">
                      {textOf(message)}
                    </p>
                  ) : (
                    <Reply message={message} orders={orders} />
                  )}
                  <News items={news.filter((item) => item.after === message.id)} />
                </div>
              ))}

              {status === "submitted" && (
                <p role="status" className="flex items-center gap-3 text-muted">
                  <LogoMark /> <span className="animate-pulse">Genie is thinking</span>
                </p>
              )}
              {preview && !previewIsStale && (
                <ConfirmCard
                  preview={preview}
                  disabled={busy}
                  onYes={() => send("Yes, place the order")}
                  onChange={() => inputRef.current?.focus()}
                />
              )}
              {previewIsStale && cart.items.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-warn-soft p-4 sm:ml-11">
                  <p>Your cart changed after this preview, so it needs another look.</p>
                  <button className="btn btn-main" onClick={() => send(askForPreview(cart))}>
                    Review again
                  </button>
                </div>
              )}
              {canPick && !preview && <DishPicks calls={lastCalls} onPick={send} />}
              {error && (
                <div
                  role="alert"
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-bad-soft p-4 text-bad sm:ml-11"
                >
                  <p>{readError(error)}</p>
                  <button className="btn btn-plain" onClick={retry}>
                    Try again
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {hasMessages && !atBottom && (
          <button
            aria-label="Go to the latest message"
            onClick={toBottom}
            className="absolute bottom-32 left-1/2 flex size-11 -translate-x-1/2 items-center justify-center rounded-full border border-line bg-white text-brand shadow-float"
          >
            <ArrowDown size={20} aria-hidden />
          </button>
        )}

        <div className="mx-auto flex w-full max-w-3xl flex-col">
          <CartButton state={cartState} sheet={cartSheet} />
          {hasMessages && <div className="px-4 pb-2 sm:px-6">{composer}</div>}
        </div>
      </main>

      <CartPanel state={cartState} busy={busy} onSay={send} sheet={cartSheet} />
    </div>
  );
}

function Reply({ message, orders }: { message: ChatMessage; orders: Order[] }) {
  const calls = toolCallsOf(message);
  const orderId = calls.findLast((call) => call.name === "place_order" && call.output?.order_id)?.output.order_id;
  const order = orders.find((item) => item.id === orderId);
  return (
    <div className="flex gap-3">
      <span className="hidden sm:block">
        <LogoMark />
      </span>
      <div className="min-w-0 flex-1 pt-1">
        <ToolTrace calls={calls} />
        <div className="max-w-[42rem] text-base leading-relaxed whitespace-pre-wrap">
          {textOf(message).replaceAll("**", "")}
        </div>
        {order && (
          <section aria-label="Live order" className="mt-4 rounded-2xl border border-line p-5">
            <OrderTracker order={order} />
          </section>
        )}
      </div>
    </div>
  );
}

/** Order progress, pushed into the chat as it happens. */
function News({ items }: { items: NewsItem[] }) {
  return items.map((item) => (
    <p
      key={item.id}
      role="status"
      className="mt-3 w-fit rounded-lg bg-good-soft px-3 py-2 font-medium text-good sm:ml-11"
    >
      {item.text}
    </p>
  ));
}

const POPULAR = 4;

/** The best dish of the best restaurants, without showing the same dish twice. */
function pickPopular({ restaurants }: SearchResult): PopularDish[] {
  const best = restaurants.map(({ name, dishes }) => ({ ...dishes[0]!, restaurantName: name }));
  return distinctDishes(best).slice(0, POPULAR);
}

function Welcome({
  suggestions,
  profile,
  popular,
  onPick,
  children,
}: {
  suggestions: Suggestions;
  profile: Profile;
  popular: PopularDish[];
  onPick: (text: string) => void;
  /** The message box. */
  children: ReactNode;
}) {
  const avoided = allergenWords(profile.allergens);
  return (
    <section className="sm:pt-[5vh]">
      <h1 className="display text-[2.75rem] sm:text-[4rem]">{suggestions.greeting}</h1>
      <p className="mt-3 text-base text-muted">
        Genie shows you {dietWord(profile.diet)} dishes {avoided && `without ${avoided} `}
        that deliver in {profile.city}.{" "}
        <Link href="/profile" className="link-inline">
          Change this
        </Link>
      </p>
      <div className="mt-7">{children}</div>
      <ul className="mt-3 flex flex-wrap gap-2">
        {suggestions.chips.map((chip) => (
          <li key={chip.label}>
            <button onClick={() => onPick(chip.prompt)} className="btn btn-plain min-h-10 px-4 font-medium">
              {chip.label}
            </button>
          </li>
        ))}
      </ul>
      {popular.length > 0 && (
        <>
          <div className="mt-10 flex items-baseline justify-between gap-4">
            <h2 className="display text-2xl">Top rated near you</h2>
            <Link href="/restaurants" className="link">
              See everything
            </Link>
          </div>
          <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4">
            {popular.map((dish) => (
              <li key={dish.id}>
                <button
                  onClick={() => onPick(`I'd like the ${dish.name} from ${dish.restaurantName}`)}
                  className="group block w-full rounded-xl text-left"
                >
                  <DishCard name={dish.name} price={dish.price} vegType={dish.vegType} detail={dish.restaurantName} />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

/** Errors before the stream starts arrive as the JSON body of the response. */
function readError(error: Error): string {
  try {
    return JSON.parse(error.message).error.message;
  } catch {
    return /fetch|network/i.test(error.message)
      ? "You seem to be offline. Check your connection and try again."
      : error.message;
  }
}
