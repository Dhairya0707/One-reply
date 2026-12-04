import { Hono } from "hono";
import { cors } from "hono/cors";
import { Bindings, Variables } from "./types";
import { healthRoute } from "./routes/health";
import { meRoute } from "./routes/me";
import { generateRoute } from "./routes/generate";
import { refineRoute } from "./routes/refine";
import { preferencesRoute } from "./routes/preferences";
import { voiceRoute } from "./routes/voice";
import { usageRoute } from "./routes/usage";
import { authRoute } from "./routes/auth";
import { adminRoute } from "./routes/admin";
import { clerkWebhookRoute } from "./routes/webhooks-clerk";
import { billingRoute } from "./routes/billing";
import { dodoWebhookRoute } from "./routes/dodoWebhook";
import { extractTraceId, generateRequestId, logStructured } from "./services/observability";

const app = new Hono<{ Bindings: Bindings; Variables: Variables }>();

// 0. Request ID & Trace Context
app.use("*", async (c, next) => {
  const requestId = generateRequestId();
  const traceId = extractTraceId(c.req.header("traceparent")) ?? crypto.randomUUID().replace(/-/g, "");
  c.set("requestId", requestId);
  c.set("traceId", traceId);
  try { c.set("executionCtx", c.executionCtx); } catch { /* Hono request unit tests have no Worker execution context. */ }
  await next();
  c.header("X-Request-Id", requestId);
});

// 1. CORS Configuration for Chrome Extension and Web Dashboard
app.use(
  "*",
  cors({
    origin: (origin, c) => {
      const localWebOrigins = new Set(["http://localhost:3000", "http://127.0.0.1:3000"]);
      if (c.env.ENVIRONMENT !== "production" && localWebOrigins.has(origin)) return origin;
      if (c.env.WEB_APP_ORIGIN && origin === c.env.WEB_APP_ORIGIN) return origin;
      if (c.env.EXTENSION_ORIGIN && origin === c.env.EXTENSION_ORIGIN) return origin;
      if (c.env.ENVIRONMENT !== "production" && origin.startsWith("chrome-extension://")) return origin;
      return undefined;
    },
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization", "Accept", "X-Request-Id", "Idempotency-Key", "traceparent"],
    exposeHeaders: ["X-Request-Id"],
    maxAge: 86400,
  })
);

// 2. Centralized Error Handler (sanitized)
app.onError((err, c) => {
  const status = Number.isInteger((err as any).status) ? (err as any).status : 500;
  const isDev = c.env.ENVIRONMENT !== "production";
  const requestId = c.get("requestId") || generateRequestId();
  logStructured("error", "api_request_failed", {
    requestId,
    traceId: c.get("traceId") || null,
    status,
    method: c.req.method,
    path: c.req.path,
    errorName: err.name || "Error",
    environment: c.env.ENVIRONMENT || "production",
  });
  return c.json(
    {
      error: status >= 500 ? (isDev && err.message ? err.message : "Internal server error") : (err.message || "Request failed"),
      requestId,
      timestamp: new Date().toISOString(),
    },
    status as any
  );
});

// 3. Mount Routes
app.route("/", healthRoute);
app.route("/", meRoute);
app.route("/", generateRoute);
app.route("/", refineRoute);
app.route("/", preferencesRoute);
app.route("/", voiceRoute);
app.route("/", usageRoute);
app.route("/", authRoute);
app.route("/", adminRoute);
app.route("/", clerkWebhookRoute);
app.route("/", billingRoute);
app.route("/", dodoWebhookRoute);

const worker = {
  fetch: app.fetch.bind(app),
  async queue(batch: MessageBatch<{ webhookEventId: string }>, env: Bindings) {
    const { processDodoWebhookEvent } = await import("./routes/dodoWebhook");
    for (const message of batch.messages) {
      try {
        await processDodoWebhookEvent(env, message.body.webhookEventId);
        message.ack();
      } catch (error) {
        console.error("Dodo webhook projection failed", {
          webhookEventId: message.body.webhookEventId,
          errorName: error instanceof Error ? error.name : "UnknownError",
          reason: error instanceof Error ? error.message : "unknown_projection_error",
        });
        await env.DB.prepare(`UPDATE webhook_events SET status='failed',attempts=attempts+1,last_error='projection_failed',next_attempt_at=unixepoch()+5 WHERE source='dodo' AND event_id=?`)
          .bind(message.body.webhookEventId).run().catch(() => undefined);
        message.retry({ delaySeconds: 5 });
      }
    }
  },
};

export default Object.assign(app, worker);
