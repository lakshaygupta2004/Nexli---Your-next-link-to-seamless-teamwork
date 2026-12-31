import express from "express";
import cors from "cors";
import { clerkMiddleware } from "@clerk/express";
import * as Sentry from "@sentry/node";
import { ENV } from "./config/env.js";
import { isDatabaseReady } from "./config/db.js";
import { clerkWebhook } from "./routes/clerk-webhook.js";
import chatRoutes from "./routes/chat.route.js";

const allowedOrigins = () => (ENV.CLIENT_URL || "").split(",").map(value => value.trim()).filter(Boolean);

export function createApp({ databaseReady = isDatabaseReady, webhook = clerkWebhook(), auth = clerkMiddleware({ authorizedParties: allowedOrigins() }), chat = chatRoutes } = {}) {
  const app = express();
  app.disable("x-powered-by");
  app.use(cors({ origin: (origin, done) => {
    const allowed = allowedOrigins();
    done(null, !origin || allowed.includes(origin));
  }, credentials: true }));
  app.get("/", (_req, res) => res.send("Welcome to Nexli API"));
  app.get("/health", (_req, res) => res.json({ status: "ok" }));
  app.get("/ready", (_req, res) => {
    const ready = databaseReady();
    res.status(ready ? 200 : 503).json({ status: ready ? "ready" : "unavailable", database: ready ? "connected" : "disconnected" });
  });
  // Preserve the raw signed webhook body before JSON parsing or auth middleware.
  app.post("/api/webhooks/clerk", express.raw({ type: "application/json", limit: "256kb" }), webhook);
  app.use(express.json({ limit: "256kb" }));
  app.use("/api/chat", auth, (_req, res, next) => databaseReady() ? next() : res.status(503).json({ message: "Service temporarily unavailable" }), chat);
  Sentry.setupExpressErrorHandler(app);
  app.use((error, _req, res, _next) => {
    if (res.headersSent) return;
    const status = error.status === 413 ? 413 : error.status === 400 ? 400 : 500;
    res.status(status).json({ message: status === 500 ? "Internal server error" : "Invalid request" });
  });
  return app;
}
