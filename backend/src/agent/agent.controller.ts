import { consumeStream, pipeUIMessageStreamToResponse } from "ai";
import type { Request, Response } from "express";
import { bearerToken, currentUserId } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import * as agentService from "./agent.service.js";
import { chatSchema } from "./agent.types.js";

export async function chat(req: Request, res: Response) {
  const input = validate(chatSchema, req.body);
  const stream = await agentService.chat(currentUserId(req), bearerToken(req)!, input);
  await pipeUIMessageStreamToResponse({
    response: res,
    stream,
    headers: { "Cache-Control": "no-cache, no-transform" },
    // Finish and save the reply even if the user closes the tab half way.
    consumeSseStream: ({ stream }) => consumeStream({ stream }),
  });
}

export async function getConversation(req: Request, res: Response) {
  res.json(await agentService.getConversation(currentUserId(req)));
}

export async function startConversation(req: Request, res: Response) {
  res.status(201).json(await agentService.startConversation(currentUserId(req)));
}

export async function getSuggestions(req: Request, res: Response) {
  res.json(await agentService.getSuggestions(currentUserId(req)));
}
