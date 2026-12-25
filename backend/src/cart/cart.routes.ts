import { Router } from "express";
import { requireUser } from "../middleware/auth.js";
import * as controller from "./cart.controller.js";

export const cartRoutes = Router();

cartRoutes.use(requireUser);
cartRoutes.get("/", controller.view);
cartRoutes.delete("/", controller.clear);
cartRoutes.post("/items", controller.addItem);
cartRoutes.put("/items/:dishId", controller.setItem);
