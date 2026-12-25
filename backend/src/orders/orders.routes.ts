import { Router } from "express";
import { requireUser } from "../middleware/auth.js";
import * as controller from "./orders.controller.js";

export const ordersRoutes = Router();

ordersRoutes.use(requireUser);
ordersRoutes.post("/preview", controller.preview);
ordersRoutes.post("/", controller.place);
ordersRoutes.get("/", controller.list);
ordersRoutes.get("/:id", controller.get);
ordersRoutes.post("/:id/cancel", controller.cancel);
