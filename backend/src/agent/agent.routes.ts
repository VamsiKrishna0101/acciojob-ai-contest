import { Router } from "express";
import { requireUser } from "../middleware/auth.js";
import { chatLimit } from "../middleware/rate-limit.js";
import * as controller from "./agent.controller.js";

export const agentRoutes = Router();

agentRoutes.use(requireUser);
agentRoutes.get("/", controller.getConversation);
agentRoutes.post("/", chatLimit, controller.chat);
agentRoutes.post("/new", controller.startConversation);
agentRoutes.get("/suggestions", controller.getSuggestions);
