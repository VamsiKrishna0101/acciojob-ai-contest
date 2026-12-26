"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { ArrowDown, MessageSquarePlus } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, errorText, rupees } from "@/lib/api";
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
import { useTicket } from "@/lib/useTicket";
import { useVoice, type VoiceLanguage } from "@/lib/useVoice";
import { distinctDishes } from "@/lib/dishes";
import { Composer } from "./Composer";
import { ConfirmCard } from "./ConfirmCard";
import { DishArt } from "./DishArt";
import { DishPicks } from "./DishPicks";
import { OrderTracker, STATUS_NEWS } from "./OrderTracker";
import { TicketButton, TicketPanel } from "./TicketPanel";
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
    const [conversation, suggestions] = await Promise.all([
      api<Conversation>("/chat/new", { method: "POST" }),
      api<Suggestions>("/chat/suggestions"),
    ]);
    setStart((old) => old && { ...old, ...conversation, suggestions });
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
          <p role="status">Opening your chat</p>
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
  const ticket = useTicket(start, (event) => {
    const text = event.type === "order" && STATUS_NEWS[event.status as Order["status"]];
    if (text) setNews((old) => [...old, { id: crypto.randomUUID(), after: lastMessageId.current ?? "", text }]);
  });
  const { cart, orders, refresh } = ticket;
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const ticketSheet = useRef<HTMLDialogElement>(null);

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

  return (
    <div className="flex min-h-0 flex-1">
      <main className="relative flex min-w-0 flex-1 flex-col">
        <div
          ref={scroller}
          onScroll={({ currentTarget: el }) => setAtBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 80)}
          className="flex-1 overflow-y-auto"
        >
          <div ref={content} className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
            {!hasMessages ? (
              <Welcome suggestions={suggestions} profile={profile} popular={start.popular} onPick={send} />
            ) : (
              <>
                <h1 className="sr-only">Chat with Genie</h1>
                <button
                  onClick={onNewChat}
                  disabled={busy}
                  className="mb-5 flex items-center gap-1.5 text-[0.95rem] text-kokum-soft hover:text-kokum"
                >
                  <MessageSquarePlus size={17} aria-hidden /> New chat
                </button>
              </>
            )}

            <div className="space-y-6">
              <News items={news.filter((item) => item.after === "")} />
              {messages.map((message) => (
                <div key={message.id}>
                  {message.role === "user" ? (
                    <p className="ml-auto w-fit max-w-[85%] rounded-xl rounded-br-sm bg-leaf px-4 pt-2.5 pb-2 whitespace-pre-wrap text-white">
                      {textOf(message)}
                    </p>
                  ) : (
                    <Reply message={message} orders={orders} />
                  )}
                  <News items={news.filter((item) => item.after === message.id)} />
                </div>
              ))}

              {status === "submitted" && (
                <p role="status" className="text-kokum-soft">
                  Genie is thinking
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
                <div className="rounded-lg bg-haldi-soft p-3">
                  <p>Your cart changed after this preview, so it needs another look.</p>
                  <button className="btn btn-main mt-2" onClick={() => send(askForPreview(cart))}>
                    Review again
                  </button>
                </div>
              )}
              {canPick && !preview && <DishPicks calls={lastCalls} onPick={send} />}
              {error && (
                <div role="alert" className="rounded-lg bg-mirchi-soft p-3 text-mirchi">
                  <p>{readError(error)}</p>
                  <button className="btn btn-plain mt-2" onClick={retry}>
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
            className="absolute bottom-32 left-1/2 flex size-10 -translate-x-1/2 items-center justify-center rounded-full bg-kokum text-white"
          >
            <ArrowDown size={20} aria-hidden />
          </button>
        )}

        <TicketButton ticket={ticket} sheet={ticketSheet} />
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
      </main>

      <TicketPanel ticket={ticket} busy={busy} onSay={send} sheet={ticketSheet} />
    </div>
  );
}

function Reply({ message, orders }: { message: ChatMessage; orders: Order[] }) {
  const calls = toolCallsOf(message);
  const orderId = calls.findLast((call) => call.name === "place_order" && call.output?.order_id)?.output.order_id;
  const order = orders.find((item) => item.id === orderId);
  return (
    <div className="max-w-[42rem]">
      <ToolTrace calls={calls} />
      <div className="text-[1.08rem] whitespace-pre-wrap">{textOf(message).replaceAll("**", "")}</div>
      {order && (
        <section
          aria-label="Live order"
          className="mt-3 rounded-lg border-[1.5px] border-steel-line bg-white px-2 py-4 sm:px-4"
        >
          <OrderTracker order={order} />
        </section>
      )}
    </div>
  );
}

/** Order progress, pushed into the chat as it happens. */
function News({ items }: { items: NewsItem[] }) {
  return items.map((item) => (
    <p key={item.id} role="status" className="mt-3 w-fit rounded-md bg-leaf-soft px-3 pt-1.5 pb-1 text-leaf-dark">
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
}: {
  suggestions: Suggestions;
  profile: Profile;
  popular: PopularDish[];
  onPick: (text: string) => void;
}) {
  const avoided = allergenWords(profile.allergens);
  return (
    <section className="pt-[4vh]">
      <h1 className="max-w-xl text-5xl sm:text-6xl">{suggestions.greeting}</h1>
      <p className="mt-3 max-w-lg text-lg">
        Genie shows you {dietWord(profile.diet)} dishes {avoided && `without ${avoided} `}
        that deliver in {profile.city}.{" "}
        <Link href="/profile" className="text-leaf underline underline-offset-4">
          Change this
        </Link>
      </p>
      <ul className="mt-7 flex flex-wrap gap-2.5">
        {suggestions.chips.map((chip) => (
          <li key={chip.label}>
            <button onClick={() => onPick(chip.prompt)} className="btn btn-plain">
              {chip.label}
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-5 text-kokum-soft">Or say it your way: “kuch teekha khana hai, 300 ke andar”</p>
      {popular.length > 0 && (
        <>
          <h2 className="mt-9 text-2xl">Top rated near you</h2>
          <ul className="-mx-4 mt-3 flex gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-4 sm:px-0">
            {popular.map((dish) => (
              <li key={dish.id} className="w-34 shrink-0 sm:w-auto">
                <button
                  onClick={() => onPick(`I'd like the ${dish.name} from ${dish.restaurantName}`)}
                  className="group block w-full rounded-lg text-left"
                >
                  <DishArt
                    name={dish.name}
                    className="w-full max-w-36 transition-transform duration-200 group-hover:rotate-12"
                  />
                  <span className="mt-2 block leading-snug font-semibold">{dish.name}</span>
                  <span className="block text-[0.95rem] text-kokum-soft">
                    {rupees(dish.price)}, {dish.restaurantName}
                  </span>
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
