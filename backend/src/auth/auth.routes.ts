import { Router } from "express";
import { requireUser } from "../middleware/auth.js";
import { credentialsLimit, evalTokenLimit } from "../middleware/rate-limit.js";
import * as controller from "./auth.controller.js";

export const authRoutes = Router();

authRoutes.post("/auth/signup", credentialsLimit, controller.signup);
authRoutes.post("/auth/login", credentialsLimit, controller.login);
authRoutes.post("/auth/logout", requireUser, controller.logout);
authRoutes.post("/auth/mcp-token", requireUser, controller.createMcpToken);
authRoutes.get("/auth/apps", requireUser, controller.listApps);
authRoutes.delete("/auth/apps/:id", requireUser, controller.disconnectApp);
authRoutes.post("/eval/token", evalTokenLimit, controller.createEvalToken);
