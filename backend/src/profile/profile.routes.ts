import { Router } from "express";
import { requireUser } from "../middleware/auth.js";
import * as controller from "./profile.controller.js";

export const profileRoutes = Router();

profileRoutes.use(requireUser);
profileRoutes.get("/", controller.get);
profileRoutes.put("/", controller.update);
