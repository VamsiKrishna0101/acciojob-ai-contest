import { z } from "zod";

export const speakSchema = z.object({ text: z.string().trim().min(1).max(3000) });

/** WAV starts with "RIFF", the size, and "WAVE". */
export const isWav = (audio: unknown): audio is Buffer =>
  Buffer.isBuffer(audio) &&
  audio.length > 44 &&
  audio.toString("latin1", 0, 4) === "RIFF" &&
  audio.toString("latin1", 8, 12) === "WAVE";
