import { Router } from "express";
import { requireUser } from "../middleware/auth.js";
import * as controller from "./mcp.controller.js";

export const mcpRoutes = Router();

mcpRoutes.all("/", requireUser, controller.handle);
