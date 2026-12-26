import { Router } from "express";
import { requireUser } from "../middleware/auth.js";
import * as controller from "./events.controller.js";

export const eventsRoutes = Router();

eventsRoutes.get("/", requireUser, controller.stream);
