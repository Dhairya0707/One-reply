import { Hono } from "hono";
import type { Bindings, Variables } from "../types";
import { logStructured } from "../services/observability";

export const clerkWebhookRoute = new Hono<{ Bindings: Bindings; Variables: Variables }>();

async function verifySvixSignature(
  secret: string,
  svixId: string,
  svixTimestamp: string,
  svixSignature: string,
  rawBody: string
): Promise<boolean> {
  const ts = Number.parseInt(svixTimestamp, 10);
  if (!Number.isFinite(ts) || Math.abs(Math.floor(Date.now() / 1000) - ts) > 300) {
    return false;
  }

  const secretBytes = Uint8Array.from(
    atob(secret.startsWith("whsec_") ? secret.slice(6) : secret),
    (c) => c.charCodeAt(0)
  );
  const key = await crypto.subtle.importKey(
    "raw",
    secretBytes,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signed = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(`${svixId}.${svixTimestamp}.${rawBody}`)
  );
  const expected = btoa(String.fromCharCode(...new Uint8Array(signed)));

  const signatures = svixSignature
    .split(" ")
    .map((s) => s.split(",")[1])
    .filter(Boolean);

  return signatures.some((sig) => sig === expected);
}

clerkWebhookRoute.post("/api/webhooks/clerk", async (c) => {
  const secret = c.env.CLERK_WEBHOOK_SECRET;
  if (!secret) {
    return c.json({ error: "Clerk webhook is not configured" }, 503);
  }

  const svixId = c.req.header("svix-id") || "";
  const svixTimestamp = c.req.header("svix-timestamp") || "";
  const svixSignature = c.req.header("svix-signature") || "";
  if (!svixId || !svixTimestamp || !svixSignature) {
    return c.json({ error: "Missing Svix signature headers" }, 400);
  }

  const rawBody = await c.req.text();
  const valid = await verifySvixSignature(secret, svixId, svixTimestamp, svixSignature, rawBody);
  if (!valid) {
    return c.json({ error: "Invalid webhook signature" }, 401);
  }

  const payload = JSON.parse(rawBody) as {
    type?: string;
    data?: {
      id?: string;
      primary_email_address_id?: string;
      email_addresses?: Array<{ id: string; email_address: string }>;
      created_at?: number;
    };
  };

  const db = c.env.DB;
  if (!db) {
    return c.json({ error: "Database unavailable" }, 503);
  }

  const eventType = payload.type || "unknown";
  const userId = payload.data?.id;

  // Deduplicate event
  const existing = await db
    .prepare("SELECT status FROM webhook_events WHERE source = 'clerk' AND event_id = ?")
    .bind(svixId)
    .first<{ status: string }>();
  if (existing?.status === "processed") {
    return c.json({ received: true, duplicate: true });
  }

  await db
    .prepare(
      `INSERT OR IGNORE INTO webhook_events (id, source, event_id, event_type, status)
       VALUES (?, 'clerk', ?, ?, 'received')`
    )
    .bind(`evt_${svixId}`, svixId, eventType)
    .run();

  try {
    if (userId && (eventType === "user.created" || eventType === "user.updated")) {
      const emails = payload.data?.email_addresses || [];
      const primary =
        emails.find((e) => e.id === payload.data?.primary_email_address_id)?.email_address ||
        emails[0]?.email_address ||
        null;

      await db
        .prepare(
          `INSERT INTO users (id, email, plan, status, created_at, updated_at)
           VALUES (?, ?, 'free', 'active', ?, unixepoch())
           ON CONFLICT(id) DO UPDATE SET
             email = COALESCE(excluded.email, users.email),
             updated_at = unixepoch()
           WHERE users.status != 'deleted'`
        )
        .bind(userId, primary, Math.floor((payload.data?.created_at || Date.now()) / 1000))
        .run();
    } else if (userId && eventType === "user.deleted") {
      await db
        .prepare(
          `UPDATE users
           SET status = 'deleted',
               deleted_at = unixepoch(),
               email = NULL,
               updated_at = unixepoch()
           WHERE id = ?`
        )
        .bind(userId)
        .run();
    }

    await db
      .prepare(
        `UPDATE webhook_events
         SET status = 'processed', processed_at = unixepoch(), last_error = NULL
         WHERE source = 'clerk' AND event_id = ?`
      )
      .bind(svixId)
      .run();

    return c.json({ received: true });
  } catch {
    logStructured("error", "clerk_webhook_failed", { eventId: svixId, eventType });
    await db
      .prepare(
        `UPDATE webhook_events
         SET status = 'failed', attempts = attempts + 1, last_error = 'processing_failed'
         WHERE source = 'clerk' AND event_id = ?`
      )
      .bind(svixId)
      .run();
    return c.json({ error: "Webhook processing failed" }, 500);
  }
});
