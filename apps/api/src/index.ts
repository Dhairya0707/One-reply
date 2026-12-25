import { AiProviderError } from "./services/ai";
import { draftError } from "./services/draft-errors";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { cors } from "hono/cors";
import { Bindings, Variables } from "./types";
import { healthRoute } from "./routes/health";
import { meRoute } from "./routes/me";
import { generateRoute } from "./routes/generate";
import { refineRoute } from "./routes/refine";
import { enhanceRoute } from "./routes/enhance";
import { replyMemoryRoute } from "./routes/reply-memory";
import { feedbackRoute } from "./routes/feedback";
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
  const start = Date.now();
  const requestId = generateRequestId();
  const traceId = extractTraceId(c.req.header("traceparent")) ?? crypto.randomUUID().replace(/-/g, "");
  c.set("requestId", requestId);
  c.set("traceId", traceId);
  try { c.set("executionCtx", c.executionCtx); } catch { /* Hono request unit tests have no Worker execution context. */ }
  await next();
  c.header("X-Request-Id", requestId);
  if (c.res.status >= 400) {
    logStructured(c.res.status >= 500 ? "error" : "warn", "api_request_completed", {
      requestId,
      traceId,
      method: c.req.method,
      path: c.req.path,
      status: c.res.status,
      durationMs: Date.now() - start,
      environment: c.env.ENVIRONMENT || "production",
    });
  }
});

app.use("*", bodyLimit({ maxSize: 512 * 1024, onError: (c) => c.json({ error: "Request body is too large" }, 413) }));

// Cloudflare's per-location limiter is an abuse guard; daily user quotas remain
// the authoritative limit for generation and other paid operations.
app.use("*", async (c, next) => {
  if (c.req.method === "OPTIONS" || c.req.path === "/health") return next();
  const limiter = c.env.API_IP_LIMITER;
  if (!limiter) {
    if (c.env.ENVIRONMENT === "production") {
      return c.json({ error: "Request protection is temporarily unavailable" }, 503);
    }
    return next();
  }
  const address = c.req.header("CF-Connecting-IP");
  if (!address) return c.json({ error: "Request protection is temporarily unavailable" }, 503);
  try {
    const result = await limiter.limit({ key: address });
    if (!result.success) {
      c.header("Retry-After", "60");
      return c.json({ error: "Too many requests. Please try again shortly." }, 429);
    }
  } catch {
    return c.json({ error: "Request protection is temporarily unavailable" }, 503);
  }
  return next();
});

// 1. CORS Configuration for Chrome Extension and Web Dashboard
app.use(
  "*",
  cors({
    origin: (origin, c) => {
      const localWebOrigins = new Set([
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3001",
      ]);
      if (c.env.ENVIRONMENT !== "production" && localWebOrigins.has(origin)) return origin;
      if (c.env.WEB_APP_ORIGIN && origin === c.env.WEB_APP_ORIGIN) return origin;
      if (c.env.ADMIN_APP_ORIGIN && origin === c.env.ADMIN_APP_ORIGIN) return origin;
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
  const failure = err instanceof AiProviderError ? draftError(err) : undefined;
  const status = failure?.status ?? (Number.isInteger((err as any).status) ? (err as any).status : 500);
  const isDev = c.env.ENVIRONMENT !== "production";
  const requestId = c.get("requestId") || generateRequestId();
  logStructured("error", "api_request_failed", {
    requestId,
    traceId: c.get("traceId") || null,
    status,
    method: c.req.method,
    path: c.req.path,
    errorName: err.name || "Error",
    // Provider errors can include user prompt/output fragments. Keep production
    // logs to the error class and request ID; detailed messages are local-only.
    errorMessage: isDev ? (err.message || null) : undefined,
    environment: c.env.ENVIRONMENT || "production",
  });
  return c.json(
    {
      code: failure?.code,
      error: failure?.error ?? (status >= 500 ? (isDev && err.message ? err.message : "OneReply couldn’t complete this request. Please try again shortly.") : (err.message || "Request failed")),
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
app.route("/", enhanceRoute);
app.route("/", preferencesRoute);
app.route("/", feedbackRoute);
app.route("/", replyMemoryRoute);
app.route("/", voiceRoute);
app.route("/", usageRoute);
app.route("/", authRoute);
app.route("/", adminRoute);
app.route("/", clerkWebhookRoute);
app.route("/", billingRoute);
app.route("/", dodoWebhookRoute);

const worker = {
  fetch: app.fetch.bind(app),
  async scheduled(_event: ScheduledController, env: Bindings, ctx: ExecutionContext) {
    ctx.waitUntil(import("./services/reply-memory-adaptive").then(({ runAdaptiveMemory }) => runAdaptiveMemory(env))
      .catch(() => console.warn("adaptive_reply_memory_schedule_failed")));
    try {
      await env.DB.prepare(`UPDATE reply_feedback SET comment = '' WHERE output_id IN (
        SELECT output_id FROM reply_feedback WHERE comment <> ''
          AND updated_at < unixepoch() - 90 * 86400 ORDER BY updated_at LIMIT 200
      )`).run();
    } catch {
      console.warn("reply_feedback_comment_cleanup_failed");
    }
    const { processAccountDeletion } = await import("./services/deletion");
    const jobs = await env.DB.prepare(`SELECT user_id FROM account_deletions WHERE status='pending' AND next_attempt_at<=unixepoch() AND lease_until<unixepoch() LIMIT 20`).all<{user_id:string}>();
    for (const job of jobs.results) await processAccountDeletion(env,job.user_id);

    const { processDodoWebhookEvent } = await import("./routes/dodoWebhook");
    const pending = await env.DB.prepare(`SELECT event_id FROM webhook_events WHERE source='dodo'
      AND status IN ('received','failed','processing') AND next_attempt_at<=unixepoch()
      AND lease_until<unixepoch() ORDER BY received_at LIMIT 20`).all<{event_id:string}>();
    for (const row of pending.results) {
      if (env.BILLING_EVENTS) {
        try { await env.BILLING_EVENTS.send({ webhookEventId: row.event_id }); }
        catch (error) {
          console.error("Dodo webhook recovery enqueue failed", {
            webhookEventId: row.event_id,
            errorName: error instanceof Error ? error.name : "UnknownError",
            reason: "recovery_enqueue_failed",
          });
        }
      } else {
        try { await processDodoWebhookEvent(env,row.event_id); }
        catch {
          await env.DB.prepare(`UPDATE webhook_events SET status='failed',attempts=attempts+1,last_error='projection_failed',
            next_attempt_at=unixepoch()+MIN(900,5*(1 << MIN(attempts,7))),lease_until=0,lease_token=NULL
            WHERE source='dodo' AND event_id=? AND status='processing'`)
            .bind(row.event_id).run().catch(() => undefined);
        }
      }
    }
  },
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
          reason: "projection_failed",
        });
        await env.DB.prepare(`UPDATE webhook_events SET status='failed',attempts=attempts+1,last_error='projection_failed',
          next_attempt_at=unixepoch()+MIN(900,5*(1 << MIN(attempts,7))),lease_until=0,lease_token=NULL
          WHERE source='dodo' AND event_id=? AND status='processing'`)
          .bind(message.body.webhookEventId).run().catch(() => undefined);
        message.retry({ delaySeconds: 5 });
      }
    }
  },
};

export default Object.assign(app, worker);
