import { convertToModelMessages, isStepCount, streamText, toUIMessageStream } from "ai";
import { viewCart } from "../cart/cart.service.js";
import { getCuisines, search } from "../catalog/catalog.service.js";
import { AppError } from "../middleware/errors.js";
import { getFavourites } from "../orders/orders.service.js";
import { getProfile } from "../profile/profile.service.js";
import { createGate, textOf } from "./agent.gate.js";
import { replyLanguage } from "./agent.language.js";
import { createModel } from "./agent.model.js";
import { buildPrompt } from "./agent.prompt.js";
import * as agentRepository from "./agent.repository.js";
import { buildSuggestions, listIdeas } from "./agent.suggestions.js";
import { connectTools } from "./agent.tools.js";
import { getWeather } from "./agent.weather.js";
import type { ChatInput, ChatMessage, Conversation, Suggestions } from "./agent.types.js";

const HISTORY_LIMIT = 20;
/** Upper bounds on what one message can cost. */
const MAX_STEPS = 10;
const MAX_OUTPUT_TOKENS = 1500;

export async function getConversation(userId: string): Promise<Conversation> {
  const id = await agentRepository.findLatestConversation(userId);
  if (!id) return startConversation(userId);
  return { conversationId: id, messages: await agentRepository.findMessages(id, 100) };
}

export async function startConversation(userId: string): Promise<Conversation> {
  return { conversationId: await agentRepository.createConversation(userId), messages: [] };
}

export async function getSuggestions(userId: string, now = new Date()): Promise<Suggestions> {
  const [profile, favourites] = await Promise.all([getProfile(userId), getFavourites(userId)]);
  const ideas = listIdeas(profile.diet, await getWeather(profile.city), now);
  const results = await Promise.all(ideas.map(({ filters }) => search(userId, filters)));
  const working = ideas.filter((_, index) => results[index]!.restaurants.length > 0);
  return buildSuggestions(profile.name, favourites[0], working, now);
}

/** Answers one message. Returns a stream of text and tool calls for the web app. */
export async function chat(userId: string, token: string, { conversationId, message, voice }: ChatInput) {
  if (!(await agentRepository.ownsConversation(userId, conversationId))) {
    throw new AppError(404, "CONVERSATION_NOT_FOUND", "Conversation not found.");
  }
  const model = createModel();
  const startedAt = Date.now();
  const gettingProfile = getProfile(userId);
  const [history, profile, weather, cart, favourites, cuisines] = await Promise.all([
    agentRepository.findMessages(conversationId, HISTORY_LIMIT),
    gettingProfile,
    gettingProfile.then(({ city }) => getWeather(city)),
    viewCart(userId),
    getFavourites(userId),
    getCuisines(userId),
  ]);

  const userMessage: ChatMessage = {
    id: crypto.randomUUID(),
    role: "user",
    parts: [{ type: "text", text: message }],
  };
  await agentRepository.saveMessage(conversationId, userMessage);
  const messages = [...history, userMessage];

  const language = replyLanguage(messages.filter(({ role }) => role === "user").map(textOf));

  const dishIds = [...cart.items, ...favourites].map(({ dishId }) => dishId);
  const { tools, close } = await connectTools(
    token,
    createGate(history, message, { cartLimit: cart.maxTotal, dishIds }),
    { budget: profile.budget, orderedIds: favourites.map(({ dishId }) => dishId) },
  );
  const result = streamText({
    model,
    instructions: buildPrompt({ profile, cart, favourites, language, cuisines, weather, voice }),
    messages: await convertToModelMessages(messages, { tools, ignoreIncompleteToolCalls: true }),
    tools,
    stopWhen: isStepCount(MAX_STEPS),
    maxOutputTokens: MAX_OUTPUT_TOKENS,
    temperature: 0.2,
    onError: ({ error }) => console.error("Genie failed:", error instanceof Error ? error.message : error),
  });

  return toUIMessageStream<typeof tools, ChatMessage>({
    stream: result.stream,
    tools,
    originalMessages: messages,
    generateMessageId: () => crypto.randomUUID(),
    messageMetadata: ({ part }) => {
      if (part.type === "start") return { language };
      if (part.type === "finish-step") return { model: part.response.modelId };
      if (part.type === "finish") {
        return {
          inputTokens: part.totalUsage.inputTokens,
          outputTokens: part.totalUsage.outputTokens,
          durationMs: Date.now() - startedAt,
        };
      }
    },
    onError: () => "Genie lost its connection. Your cart shows what was done so far. Please try again.",
    onEnd: async ({ responseMessage }) => {
      await close();
      if (responseMessage.parts.length > 0) {
        await agentRepository.saveMessage(conversationId, responseMessage);
      }
    },
  });
}
