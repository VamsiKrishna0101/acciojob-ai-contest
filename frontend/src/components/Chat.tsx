"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { ArrowDown, SquarePen } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { api, errorText } from "@/lib/api";
import { boardOf, pickDishes, type BoardDish } from "@/lib/board";
import { takeForGenie } from "@/lib/handoff";
import {
  textOf,
  type Cart,
  type ChatMessage,
  type Order,
  type Profile,
  type SearchResult,
  type Suggestions,
} from "@/lib/types";
import { useCart } from "@/lib/useCart";
import { useVoice, type VoiceLanguage } from "@/lib/useVoice";
import { CartBar } from "./CartBar";
import { Composer } from "./Composer";
import { Conversation, type NewsItem } from "./Conversation";
import { DishGridLoading } from "./DishGrid";
import { FoodBoard } from "./FoodBoard";
import { TopBar } from "./Navigation";
import { STATUS_NEWS } from "./OrderTracker";

interface SavedChat {
  conversationId: string;
  messages: ChatMessage[];
}

interface Start extends SavedChat {
  cart: Cart;
  orders: Order[];
  profile: Profile;
  suggestions: Suggestions;
  popular: BoardDish[];
}

/** Loads everything once, then opens the conversation. */
export function Chat() {
  const [start, setStart] = useState<Start | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const [conversation, cart, orders, profile, suggestions, search] = await Promise.all([
        api<SavedChat>("/chat"),
        api<Cart>("/cart"),
        api<Order[]>("/orders"),
        api<Profile>("/profile"),
        api<Suggestions>("/chat/suggestions"),
        api<SearchResult>("/restaurants"),
      ]);
      setStart({ ...conversation, cart, orders, profile, suggestions, popular: pickDishes(search.restaurants) });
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

  if (start) return <ChatRoom key={start.conversationId} start={start} onNewChat={startNewChat} />;
  return (
    <Split
      chat={
        <div className="flex-1 space-y-3 p-4 lg:p-7">
          {error ? (
            <>
              <p role="alert">{error}</p>
              <button className="btn btn-main" onClick={load}>
                Try again
              </button>
            </>
          ) : (
            <>
              <p role="status" className="sr-only">
                Opening your chat
              </p>
              <div className="skeleton h-5" />
              <div className="skeleton h-5 w-2/3" />
            </>
          )}
        </div>
      }
      food={
        <div aria-hidden className="mx-auto w-full max-w-6xl px-4 pt-4 lg:px-10">
          <div className="skeleton mt-1 mb-6 h-10 w-2/3 lg:mb-14 lg:w-96" />
          <DishGridLoading />
        </div>
      }
    />
  );
}

/** Chat on the left and food on the right. On phones the food is above the chat, and makes room for the keyboard. */
function Split({ topBar, chat, food }: { topBar?: ReactNode; chat: ReactNode; food: ReactNode }) {
  return (
    <>
      <TopBar split>{topBar}</TopBar>
      <main className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <section
          aria-label="Chat"
          className="relative flex min-h-0 flex-1 flex-col bg-page lg:w-96 lg:flex-none lg:border-r lg:border-line min-[90rem]:w-110"
        >
          {chat}
        </section>
        <section
          aria-label="Food"
          className="order-first flex max-h-[58%] min-w-0 shrink-0 flex-col overflow-hidden border-b border-line lg:order-none lg:max-h-none lg:flex-1 lg:shrink lg:border-0 [@media(max-height:480px)_and_(max-width:1023px)]:hidden"
        >
          {food}
        </section>
      </main>
    </>
  );
}

function ChatRoom({ start, onNewChat }: { start: Start; onNewChat: () => Promise<void> }) {
  const { conversationId } = start;
  const [news, setNews] = useState<NewsItem[]>([]);
  const [draft, setDraft] = useState("");
  const [language, setLanguage] = useState<VoiceLanguage>("en-IN");
  const [speaking, setSpeaking] = useState(false);
  const lastMessageId = useRef<string | undefined>(undefined);
  const cartState = useCart(start, (event) => {
    const text = event.type === "order" && STATUS_NEWS[event.status as Order["status"]];
    if (text) setNews((old) => [...old, { id: crypto.randomUUID(), after: lastMessageId.current ?? "", text }]);
  });
  const { cart, setCart, orders, refresh } = cartState;
  const inputRef = useRef<HTMLTextAreaElement>(null);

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
    const saved = await api<SavedChat>("/chat").catch(() => null);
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

  // On a laptop the user can start typing at once. On a phone that would open the keyboard.
  useEffect(() => {
    if (window.matchMedia("(hover: hover)").matches) inputRef.current?.focus();
  }, []);

  const board = boardOf(messages, busy);
  const isStale = board.kind === "check" && !busy && board.preview.total !== cart.total;

  const chat = (
    <>
      <div
        ref={scroller}
        onScroll={({ currentTarget: el }) => setAtBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 80)}
        className="flex-1 overflow-y-auto"
      >
        <div ref={content} className="px-4 py-4 lg:px-7 lg:py-5">
          <Conversation
            messages={messages}
            news={news}
            busy={busy}
            profile={start.profile}
            suggestions={start.suggestions}
            onSay={send}
          />
          {error && (
            <div role="alert" className="mt-5 space-y-3 rounded-xl bg-bad-soft p-4 text-bad">
              <p>{readError(error)}</p>
              <button className="btn btn-plain" onClick={retry}>
                Try again
              </button>
            </div>
          )}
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
      <div className="px-4 pb-1.5 lg:px-7 lg:pb-3">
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
      </div>
    </>
  );

  return (
    <Split
      topBar={
        hasMessages && (
          <button onClick={onNewChat} disabled={busy} className="btn btn-plain min-h-10 px-3.5">
            <SquarePen size={16} aria-hidden /> New chat
          </button>
        )
      }
      chat={chat}
      food={
        <>
          <FoodBoard
            board={board}
            isStale={isStale}
            greeting={start.suggestions.greeting}
            popular={start.popular}
            profile={start.profile}
            cart={cart}
            onCart={setCart}
            orders={orders}
            busy={busy}
            onSay={send}
            onType={() => inputRef.current?.focus()}
          />
          <CartBar state={cartState} busy={busy} inView={isStale ? undefined : board.kind} onSay={send} />
        </>
      }
    />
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
