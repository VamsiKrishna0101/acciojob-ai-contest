import Link from "next/link";
import type { ReactNode } from "react";
import { readOffers } from "@/lib/offers";
import { chooseText, quickAnswers } from "@/lib/quickAnswers";
import {
  allergenWords,
  dietWord,
  textOf,
  toolCallsOf,
  type ChatMessage,
  type Profile,
  type Suggestions,
} from "@/lib/types";
import { Offers } from "./Offers";
import { ToolTrace } from "./ToolTrace";

export interface NewsItem {
  id: string;
  /** The message it appears under. Empty in a new chat. */
  after: string;
  text: string;
}

/** What was said, what Genie did, and what the kitchen reports. */
export function Conversation({
  messages,
  news,
  busy,
  profile,
  suggestions,
  food,
  onSay,
}: {
  messages: ChatMessage[];
  news: NewsItem[];
  busy: boolean;
  profile: Profile;
  suggestions: Suggestions;
  /** On phones: the dishes or the order, and the message they belong to. */
  food?: { after?: string; view: ReactNode };
  onSay: (text: string) => void;
}) {
  const last = messages.at(-1);
  const isWaiting = busy && !(last?.role === "assistant" && (textOf(last) || toolCallsOf(last).length > 0));
  return (
    <div role="log" aria-label="Conversation" aria-busy={busy} className="space-y-5">
      {food && !food.after && (
        <div className="-mx-4 -mt-4 overflow-hidden sm:mx-0 sm:mt-0 sm:rounded-[1.75rem]">{food.view}</div>
      )}
      {messages.length === 0 && (
        <>
          <Opening profile={profile} />
          <Answers options={suggestions.chips.map(({ label, prompt }) => [label, prompt])} onPick={onSay} />
        </>
      )}
      <News items={news.filter((item) => item.after === "")} />
      {messages.map((message, index) => (
        <div key={message.id} className="space-y-5 empty:hidden">
          {message.role === "user" ? (
            <p className="ml-auto w-fit max-w-[85%] rounded-3xl rounded-br-md bg-black px-4.5 py-2.5 text-[1.0625rem] leading-snug whitespace-pre-wrap text-white">
              {textOf(message)}
            </p>
          ) : (
            <Reply
              message={message}
              food={food?.after === message.id && food.view}
              offers={readOffers(messages, index, busy && message === last)}
              busy={busy}
              onSay={onSay}
            />
          )}
          <News items={news.filter((item) => item.after === message.id)} />
        </div>
      ))}
      {isWaiting && (
        <p role="status" className="animate-pulse text-muted">
          Genie is thinking
        </p>
      )}
      {!busy && <Answers options={quickAnswers(last).map((text) => [text, text])} onPick={onSay} />}
    </div>
  );
}

function Opening({ profile }: { profile: Profile }) {
  const avoided = allergenWords(profile.allergens);
  return (
    <p className="text-lg leading-snug lg:text-xl lg:leading-snug">
      Tell me what you feel like eating. I only show {dietWord(profile.diet)} dishes {avoided && `without ${avoided} `}
      that deliver in {profile.city}.{" "}
      <Link href="/profile" className="link-inline">
        Change this
      </Link>
    </p>
  );
}

/** What Genie did, what came out of it, and what Genie says about it: the question is next to the answers. */
function Reply({
  message,
  food,
  offers: { before, offers, after },
  busy,
  onSay,
}: {
  message: ChatMessage;
  food: ReactNode;
  offers: ReturnType<typeof readOffers>;
  busy: boolean;
  onSay: (text: string) => void;
}) {
  const calls = toolCallsOf(message);
  if (!textOf(message) && calls.length === 0) return null;
  const words = "text-[1.0625rem] leading-normal whitespace-pre-wrap";
  return (
    <div>
      <ToolTrace calls={calls} />
      {food && <div className="-mx-2 mb-4 overflow-hidden rounded-[1.75rem] sm:mx-0">{food}</div>}
      <div className={words}>{before}</div>
      {offers.length > 0 && (
        <Offers offers={offers} disabled={busy} onChoose={(offer) => onSay(chooseText(offer, message))} />
      )}
      {after && <div className={words}>{after}</div>}
    </div>
  );
}

/** Order progress, pushed into the chat as it happens. */
function News({ items }: { items: NewsItem[] }) {
  return items.map((item) => (
    <p
      key={item.id}
      role="status"
      className="w-fit rounded-xl bg-good-soft px-3.5 py-2 leading-snug font-semibold text-good"
    >
      {item.text}
    </p>
  ));
}

/** One tap instead of typing. */
function Answers({ options, onPick }: { options: [label: string, text: string][]; onPick: (text: string) => void }) {
  if (options.length === 0) return null;
  return (
    <ul
      aria-label="Quick answers"
      className="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0"
    >
      {options.map(([label, text]) => (
        <li key={label}>
          <button onClick={() => onPick(text)} className="btn btn-plain min-h-10 px-4 font-semibold whitespace-nowrap">
            {label}
          </button>
        </li>
      ))}
    </ul>
  );
}
