import express from "express";
import { errorHandler, notFound } from "./middleware/errors.js";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "100kb" }));

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  // Feature routes are added here as each module is built.

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
