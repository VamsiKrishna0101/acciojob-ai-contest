"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { ArrowDown, SquarePen } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type UIEvent } from "react";
import { api, errorText } from "@/lib/api";
import { boardOf, pickDishes } from "@/lib/board";
import type { BoardDish } from "@/lib/dishes";
import { offersOf } from "@/lib/offers";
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
import { openAudio } from "@/lib/voice/engine";
import { useIsPhone } from "@/lib/useIsPhone";
import { useVoice } from "@/lib/voice/useVoice";
import { CartBar } from "./CartBar";
import { ChatLayout } from "./ChatLayout";
import { Composer, ReadAloud } from "./Composer";
import { Conversation, type NewsItem } from "./Conversation";
import { DishStageLoading } from "./DishStage";
import { FoodBoard } from "./FoodBoard";
import { STATUS_NEWS } from "./OrderTracker";
import { VoiceBar } from "./VoiceBar";
import { VoiceScreen } from "./VoiceScreen";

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
  hasSarvam: boolean;
}

/** Loads everything once, then opens the conversation. */
export function Chat() {
  const [start, setStart] = useState<Start | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const [conversation, cart, orders, profile, suggestions, search, voice] = await Promise.all([
        api<SavedChat>("/chat"),
        api<Cart>("/cart"),
        api<Order[]>("/orders"),
        api<Profile>("/profile"),
        api<Suggestions>("/chat/suggestions"),
        api<SearchResult>("/restaurants"),
        api<{ sarvam: boolean }>("/voice"),
      ]);
      const popular = pickDishes(search.restaurants);
      setStart({ ...conversation, cart, orders, profile, suggestions, popular, hasSarvam: voice.sarvam });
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
    <ChatLayout
      chat={
        <div className="flex-1 space-y-3 overflow-hidden p-4 lg:p-7">
          {!error && (
            <div className="-mx-4 -mt-4 mb-4 lg:hidden">
              <DishStageLoading />
            </div>
          )}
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
      food={<DishStageLoading />}
    />
  );
}

function ChatRoom({ start, onNewChat }: { start: Start; onNewChat: () => Promise<void> }) {
  const { conversationId } = start;
  const [news, setNews] = useState<NewsItem[]>([]);
  const [draft, setDraft] = useState("");
  const [readsAloud, setReadsAloud] = useState(false);
  const [atBottom, setAtBottom] = useState(true);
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
        prepareSendMessagesRequest: ({ messages, body }) => ({
          body: { conversationId, message: textOf(messages.at(-1)!), ...body },
        }),
      }),
  );

  const reply = useRef("");
  const { messages, setMessages, sendMessage, status, error, clearError } = useChat<ChatMessage>({
    id: conversationId,
    messages: start.messages,
    transport,
    onFinish: ({ message, isError }) => {
      void refresh();
      reply.current = isError ? "" : textOf(message);
    },
  });
  const busy = status === "submitted" || status === "streaming";
  const lastMessage = messages.at(-1);

  /** Sends a message and returns the reply. It is empty when something went wrong. */
  async function ask(text: string, options: { voice?: boolean } = {}): Promise<string> {
    reply.current = "";
    clearError();
    setDraft("");
    setAtBottom(true);
    await sendMessage({ text }, { body: options });
    return reply.current;
  }

  const voice = useVoice({ hasSarvam: start.hasSarvam, ask: (text) => ask(text, { voice: true }) });
  const isTalking = voice.phase !== "off";

  /** Typed or tapped. During a conversation by voice it is an answer like any other. */
  async function send(text: string) {
    if (!text.trim() || busy) return;
    if (isTalking) return voice.talk(text.trim());
    voice.stop(); // It may still be reading the last reply.
    if (readsAloud) openAudio();
    const answer = await ask(text.trim());
    if (readsAloud && answer) await voice.read(answer);
  }

  /** From talking to typing. */
  function type() {
    voice.close();
    requestAnimationFrame(() => inputRef.current?.focus()); // The field is back by then.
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
      void send(textOf(lastAsked));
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
  const toBottom = useCallback(() => {
    const element = scroller.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, []);
  const lastScroll = useRef({ top: 0, height: 0 });
  function onScroll({ currentTarget: { scrollTop: top, scrollHeight: height, clientHeight } }: UIEvent<HTMLElement>) {
    // Something new, such as the bill, also moves the page. Only the user can scroll up.
    const isUp = height === lastScroll.current.height && top < lastScroll.current.top;
    lastScroll.current = { top, height };
    if (height - top - clientHeight < 80) setAtBottom(true);
    else if (isUp) setAtBottom(false);
  }
  const content = useRef<HTMLDivElement>(null);
  const hasMessages = messages.length > 0;
  useEffect(() => {
    if (!hasMessages || !atBottom || !content.current || !scroller.current) return;
    const observer = new ResizeObserver(toBottom);
    observer.observe(content.current);
    observer.observe(scroller.current); // It gets smaller when a phone opens the keyboard.
    return () => observer.disconnect();
  }, [hasMessages, atBottom, toBottom]);

  // The voice buttons are gone after a conversation, so the keyboard goes back to where it began.
  const talkButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!isTalking && !voice.isOpen) return;
    return () =>
      void requestAnimationFrame(() => {
        if (document.activeElement === document.body) talkButton.current?.focus();
      });
  }, [isTalking, voice.isOpen]);

  // On a laptop the user can start typing at once. On a phone that would open the keyboard.
  useEffect(() => {
    if (window.matchMedia("(hover: hover)").matches) inputRef.current?.focus();
  }, []);

  const board = boardOf(messages, busy);
  const isStale = board.kind === "check" && !busy && board.preview.total !== cart.total;

  const voiceHint =
    board.kind === "check" && !isStale
      ? "Say “haan, kar do” to order it, or say what to change."
      : offersOf(messages).length > 0
        ? "Say the dish you want, or “pehla wala”."
        : hasMessages
          ? "Hindi, English or both."
          : "Say “kuch teekha chahiye”.";

  function onReadsAloud(on: boolean) {
    setReadsAloud(on);
    if (!on) voice.stop();
  }

  const isPhone = useIsPhone();
  // On a phone there is room for one list, and the one in the chat has Genie's reasons.
  const isInChat = board.kind === "dishes" && Boolean(board.loading || board.isListed);
  const foodBoard = (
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
      onType={type}
    />
  );
  // On a phone the food scrolls away with the message it belongs to.
  const isInView = !isStale && (!isPhone || busy || board.after === lastMessage?.id);
  const cartBar = (
    <CartBar
      state={cartState}
      busy={busy}
      inView={isInView ? board.kind : undefined}
      className="mb-2 rounded-2xl"
      onSay={send}
    />
  );

  const chat = (
    <>
      {voice.isOpen && <VoiceScreen voice={voice} hint={voiceHint} onType={type} />}
      <div ref={scroller} onScroll={onScroll} className="relative flex-1 overflow-y-auto">
        <div ref={content} className="px-4 py-4 lg:px-7 lg:py-5">
          {/* The food has the heading of the page, if it is there. */}
          {isPhone && isInChat && <h1 className="sr-only">Chat with Genie</h1>}
          <Conversation
            messages={messages}
            news={news}
            busy={busy}
            profile={start.profile}
            suggestions={start.suggestions}
            food={isPhone ? { after: board.after, view: !isInChat && foodBoard } : undefined}
            onSay={send}
          />
          {error && (
            <div role="alert" className="mt-5 space-y-3 rounded-2xl bg-bad-soft p-4 text-bad">
              <p>{readError(error)}</p>
              <button className="btn btn-plain" onClick={retry}>
                Try again
              </button>
            </div>
          )}
        </div>
      </div>
      {/* On phones the messages fade out behind it. */}
      <div className="relative bg-white px-4 pb-2 before:pointer-events-none before:absolute before:inset-x-0 before:-top-5 before:h-5 before:bg-linear-to-t before:from-white lg:px-7 lg:pb-3 lg:before:hidden">
        {hasMessages && !atBottom && (
          <button
            aria-label="Go to the latest message"
            onClick={toBottom}
            className="absolute -top-14 left-1/2 flex size-11 -translate-x-1/2 items-center justify-center rounded-full bg-black text-white"
          >
            <ArrowDown size={20} aria-hidden />
          </button>
        )}
        {isPhone && cartBar}
        {isTalking && !voice.isOpen ? (
          <VoiceBar voice={voice} hint={voiceHint} />
        ) : (
          <Composer
            inputRef={inputRef}
            talkRef={talkButton}
            value={draft}
            onValue={setDraft}
            onSend={() => send(draft)}
            busy={busy}
            voice={voice}
            readsAloud={readsAloud}
            onReadsAloud={onReadsAloud}
          />
        )}
      </div>
    </>
  );

  return (
    <ChatLayout
      topBar={
        <div className="flex items-center gap-1.5">
          {voice.canTalk && <ReadAloud on={readsAloud} onChange={onReadsAloud} className="size-10 lg:hidden" />}
          {hasMessages && (
            <button onClick={onNewChat} disabled={busy} className="btn btn-plain min-h-10 px-4">
              <SquarePen size={16} aria-hidden /> New chat
            </button>
          )}
        </div>
      }
      chat={chat}
      food={
        !isPhone && (
          <>
            {foodBoard}
            {cartBar}
          </>
        )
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
