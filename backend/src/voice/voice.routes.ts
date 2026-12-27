import express, { Router } from "express";
import { requireUser } from "../middleware/auth.js";
import { previewLimit, voiceLimit } from "../middleware/rate-limit.js";
import * as controller from "./voice.controller.js";

export const voiceRoutes = Router();

// 30 seconds of speech, which is also the most that Sarvam takes at once.
const recording = express.raw({ type: "audio/wav", limit: "1mb" });

voiceRoutes.get("/", requireUser, controller.getVoice);
voiceRoutes.post("/listen", requireUser, voiceLimit, recording, controller.listen);
voiceRoutes.post("/preview", requireUser, previewLimit, recording, controller.listen);
voiceRoutes.post("/speak", requireUser, voiceLimit, controller.speak);
