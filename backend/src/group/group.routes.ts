import { Router } from "express";
import { requireUser } from "../middleware/auth.js";
import { guestLimit } from "../middleware/rate-limit.js";
import * as controller from "./group.controller.js";

export const groupRoutes = Router();

groupRoutes.post("/", requireUser, controller.share);

// Guests have no account. The code in the link is what gives access.
groupRoutes.get("/:code", guestLimit, controller.view);
groupRoutes.post("/:code/items", guestLimit, controller.addItem);
groupRoutes.get("/:code/events", guestLimit, controller.events);
