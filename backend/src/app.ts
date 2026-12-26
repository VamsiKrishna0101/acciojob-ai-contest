import express from "express";
import { agentRoutes } from "./agent/agent.routes.js";
import { authRoutes } from "./auth/auth.routes.js";
import { cartRoutes } from "./cart/cart.routes.js";
import { catalogRoutes } from "./catalog/catalog.routes.js";
import { eventsRoutes } from "./events/events.routes.js";
import { groupRoutes } from "./group/group.routes.js";
import { mcpRoutes } from "./mcp/mcp.routes.js";
import { errorHandler, notFound } from "./middleware/errors.js";
import { ordersRoutes } from "./orders/orders.routes.js";
import { profileRoutes } from "./profile/profile.routes.js";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  // The host's proxy sits in front of us. This gives rate limits the real client IP.
  app.set("trust proxy", 1);
  app.use(express.json({ limit: "100kb" }));

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/api", authRoutes);
  app.use("/api/profile", profileRoutes);
  app.use("/api/restaurants", catalogRoutes);
  app.use("/api/cart", cartRoutes);
  app.use("/api/orders", ordersRoutes);
  app.use("/api/group", groupRoutes);
  app.use("/api/events", eventsRoutes);
  app.use("/api/chat", agentRoutes);
  app.use("/mcp", mcpRoutes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
