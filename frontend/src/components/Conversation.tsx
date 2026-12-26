import Link from "next/link";
import { quickAnswers } from "@/lib/quickAnswers";
import {
  allergenWords,
  dietWord,
  textOf,
  toolCallsOf,
  type ChatMessage,
  type Profile,
  type Suggestions,
} from "@/lib/types";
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
  onSay,
}: {
  messages: ChatMessage[];
  news: NewsItem[];
  busy: boolean;
  profile: Profile;
  suggestions: Suggestions;
  onSay: (text: string) => void;
}) {
  const last = messages.at(-1);
  const isWaiting = busy && !(last?.role === "assistant" && (textOf(last) || toolCallsOf(last).length > 0));
  return (
    <div role="log" aria-label="Conversation" aria-busy={busy} className="space-y-5">
      {messages.length === 0 && (
        <>
          <Opening profile={profile} />
          <Answers options={suggestions.chips.map(({ label, prompt }) => [label, prompt])} onPick={onSay} />
        </>
      )}
      <News items={news.filter((item) => item.after === "")} />
      {messages.map((message) => (
        <div key={message.id} className="space-y-5 empty:hidden">
          {message.role === "user" ? (
            <p className="ml-auto w-fit max-w-[85%] rounded-3xl rounded-br-md bg-black px-4.5 py-2.5 text-[1.0625rem] leading-snug whitespace-pre-wrap text-white">
              {textOf(message)}
            </p>
          ) : (
            <Reply message={message} />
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

function Reply({ message }: { message: ChatMessage }) {
  const text = textOf(message).replaceAll("**", "");
  const calls = toolCallsOf(message);
  if (!text && calls.length === 0) return null;
  return (
    <div>
      <ToolTrace calls={calls} />
      <div className="text-[1.0625rem] leading-normal whitespace-pre-wrap">{text}</div>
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
    <ul aria-label="Quick answers" className="flex flex-wrap gap-2">
      {options.map(([label, text]) => (
        <li key={label}>
          <button onClick={() => onPick(text)} className="btn btn-plain min-h-10 px-4 font-semibold">
            {label}
          </button>
        </li>
      ))}
    </ul>
  );
}
