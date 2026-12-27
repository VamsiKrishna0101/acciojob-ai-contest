import type { Request, Response } from "express";
import { AppError } from "../middleware/errors.js";
import { validate } from "../middleware/validate.js";
import * as voiceService from "./voice.service.js";
import { isWav, speakSchema } from "./voice.types.js";

export function getVoice(_req: Request, res: Response) {
  res.json({ sarvam: voiceService.isReady() });
}

export async function listen(req: Request, res: Response) {
  if (!isWav(req.body)) throw new AppError(400, "VALIDATION_ERROR", "Send the recording as audio/wav.");
  res.json({ text: await voiceService.listen(req.body) });
}

export async function speak(req: Request, res: Response) {
  const { text } = validate(speakSchema, req.body);
  const audio = await voiceService.speak(text);
  res.type("audio/mpeg").send(audio);
}
