import type { UIMessage } from "ai";
import { z } from "zod";

export const chatSchema = z.object({
  conversationId: z.uuid(),
  message: z.string().trim().min(1).max(1000),
});
export type ChatInput = z.output<typeof chatSchema>;

/** Attached to each reply. The evals use it to report cost and latency. */
export interface ReplyInfo {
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
