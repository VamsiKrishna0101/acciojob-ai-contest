import type { UIMessage } from "ai";
import { z } from "zod";
import type { ReplyLanguage } from "./agent.language.js";

export const chatSchema = z.object({
  conversationId: z.uuid(),
  message: z.string().trim().min(1).max(1000),
  /** The user is talking, and will hear the reply. */
  voice: z.boolean().default(false),
});
export type ChatInput = z.output<typeof chatSchema>;

/** Attached to each reply. The evals use it to report cost and latency. */
export interface ReplyInfo {
  /** The web app offers its quick answers in the same language. */
  language?: ReplyLanguage;
  model?: string;
  inputTokens?: number;
  outputTokens?: number;
  durationMs?: number;
}

export type ChatMessage = UIMessage<ReplyInfo>;

export interface Conversation {
  conversationId: string;
  messages: ChatMessage[];
}

export interface Suggestions {
  greeting: string;
  /** Tapping a chip sends its prompt. */
  chips: { label: string; prompt: string }[];
}
