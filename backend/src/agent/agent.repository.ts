import { and, desc, eq } from "drizzle-orm";
import { db } from "../db/client.js";
import { conversations, messages } from "../db/schema.js";
import type { ChatMessage } from "./agent.types.js";

export async function createConversation(userId: string): Promise<string> {
  const [row] = await db.insert(conversations).values({ userId }).returning({ id: conversations.id });
  return row!.id;
}

export async function findLatestConversation(userId: string): Promise<string | undefined> {
  const [row] = await db
    .select({ id: conversations.id })
    .from(conversations)
    .where(eq(conversations.userId, userId))
    .orderBy(desc(conversations.createdAt))
    .limit(1);
  return row?.id;
}

export async function ownsConversation(userId: string, id: string): Promise<boolean> {
  const rows = await db
    .select({ id: conversations.id })
    .from(conversations)
    .where(and(eq(conversations.id, id), eq(conversations.userId, userId)));
  return rows.length > 0;
}

export async function saveMessage(conversationId: string, message: ChatMessage) {
  const role = message.role === "user" ? "user" : "assistant";
  await db.insert(messages).values({ conversationId, role, content: message, createdAt: new Date() });
}

/** The newest messages, in the order they were sent. */
export async function findMessages(conversationId: string, limit: number): Promise<ChatMessage[]> {
  const rows = await db
    .select({ content: messages.content })
    .from(messages)
    .where(eq(messages.conversationId, conversationId))
    .orderBy(desc(messages.createdAt))
    .limit(limit);
  return rows.map((row) => row.content as ChatMessage).reverse();
}
