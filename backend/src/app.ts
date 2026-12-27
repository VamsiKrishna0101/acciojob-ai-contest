import { sql } from "drizzle-orm";
import express from "express";
import { agentRoutes } from "./agent/agent.routes.js";
import { authRoutes } from "./auth/auth.routes.js";
import { cartRoutes } from "./cart/cart.routes.js";
import { catalogRoutes } from "./catalog/catalog.routes.js";
import { db } from "./db/client.js";
import { eventsRoutes } from "./events/events.routes.js";
import { groupRoutes } from "./group/group.routes.js";
import { mcpRoutes } from "./mcp/mcp.routes.js";
import { errorHandler, notFound } from "./middleware/errors.js";
import { ordersRoutes } from "./orders/orders.routes.js";
import { profileRoutes } from "./profile/profile.routes.js";
import { voiceRoutes } from "./voice/voice.routes.js";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  // The host's proxy sits in front of us. This gives rate limits the real client IP.
  app.set("trust proxy", 1);
  app.use(express.json({ limit: "100kb" }));

  // Without its database the backend can do nothing, so that counts as ill.
  app.get("/health", async (_req, res) => {
    const works = await db.execute(sql`select 1`).then(
      () => true,
      () => false,
    );
    res.status(works ? 200 : 503).json({ status: works ? "ok" : "no database" });
  });

  app.use("/api", authRoutes);
  app.use("/api/profile", profileRoutes);
  app.use("/api/restaurants", catalogRoutes);
  app.use("/api/cart", cartRoutes);
  app.use("/api/orders", ordersRoutes);
  app.use("/api/group", groupRoutes);
  app.use("/api/events", eventsRoutes);
  app.use("/api/chat", agentRoutes);
  app.use("/api/voice", voiceRoutes);
  app.use("/mcp", mcpRoutes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
