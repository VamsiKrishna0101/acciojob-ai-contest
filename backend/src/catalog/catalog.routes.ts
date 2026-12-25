import { Router } from "express";
import { requireUser } from "../middleware/auth.js";
import * as controller from "./catalog.controller.js";

export const catalogRoutes = Router();

catalogRoutes.get("/", requireUser, controller.search);
catalogRoutes.get("/:id/menu", requireUser, controller.getMenu);
