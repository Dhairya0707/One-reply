import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { replyMemoryLearningStatements } from "../services/reply-memory-learning";
import { clerkAuth } from "../middleware/auth";
import { emitLangfuseScore } from "../services/observability";
import type { Bindings, Variables } from "../types";

export const feedbackRoute = new Hono<{ Bindings: Bindings; Variables: Variables }>();
const path = "/api/reply-feedback/:outputId";
const reason = z.enum([
  "too_ai", "generic", "too_long", "too_short", "too_formal", "too_casual",
  "missed_context", "not_my_style", "repetitive", "too_many_emojis",
  "ignored_instructions", "other",
]);
const feedback = z.object({
  rating: z.enum(["up", "down"]),
  reasons: z.array(reason).max(12).default([]),
  comment: z.string().trim().max(500).default(""),
});
const eligibleOutput = `SELECT r.request_id FROM usage_requests r JOIN users u ON u.id = r.user_id
  WHERE r.request_id = ? AND r.user_id = ? AND u.status = 'active'
    AND r.status = 'succeeded' AND r.output_feature IS NOT NULL`;

async function learnFromVote(db: D1Database, user: string, output: string) {
  try {
    const settings = await db.prepare("SELECT enabled FROM reply_memory_settings WHERE user_id = ?")
      .bind(user).first<{ enabled: number }>();
    if (settings?.enabled === 1) await db.batch(replyMemoryLearningStatements(db, user, output));
  } catch {
    console.warn("reply_memory_learning_failed");
  }
}

feedbackRoute.get("/api/reply-feedback", clerkAuth, async (c) => {
  const rows = await c.env.DB.prepare(`SELECT f.output_id AS outputId, r.output_feature AS feature,
      r.memory_exposure AS memoryExposure, f.rating, f.reasons, f.comment,
      f.created_at AS createdAt, f.updated_at AS updatedAt,
      CASE
        WHEN e.output_id IS NULL THEN NULL
        WHEN e.processed_at IS NULL THEN 'queued'
        ELSE 'analyzed'
      END AS noteStatus
    FROM reply_feedback f
    JOIN usage_requests r ON r.request_id = f.output_id
    JOIN users u ON u.id = r.user_id
    LEFT JOIN reply_memory_note_evidence e ON e.output_id = f.output_id
    WHERE r.user_id = ? AND u.status = 'active' AND r.status = 'succeeded' AND r.output_feature IS NOT NULL
    ORDER BY f.updated_at DESC, f.output_id DESC LIMIT 50`)
    .bind(c.get("userId"))
    .all<{
      outputId: string;
      feature: "generate" | "refine" | "enhance";
      memoryExposure: string | null;
      rating: "up" | "down";
      reasons: string;
      comment: string;
      createdAt: number;
      updatedAt: number;
      noteStatus: "queued" | "analyzed" | null;
    }>();
  c.header("Cache-Control", "private, no-store");
  return c.json({
    items: rows.results.map(row => ({
      ...row,
      reasons: (() => { try { return JSON.parse(row.reasons); } catch { return []; } })(),
    })),
  });
});

feedbackRoute.get(path, clerkAuth, async (c) => {
  const row = await c.env.DB.prepare(`SELECT f.rating, f.reasons, f.comment
    FROM (${eligibleOutput}) AS output LEFT JOIN reply_feedback f ON f.output_id = output.request_id`)
    .bind(c.req.param("outputId"), c.get("userId"))
    .first<{ rating: "up" | "down" | null; reasons: string; comment: string }>();
  if (!row) return c.json({ error: "Output not found" }, 404);
  c.header("Cache-Control", "private, no-store");
  return c.json({ feedback: row.rating ? { ...row, reasons: JSON.parse(row.reasons) } : null });
});

feedbackRoute.put(path, clerkAuth, zValidator("json", feedback), async (c) => {
  const { rating, reasons, comment } = c.req.valid("json");
  const vote = {
    rating,
    reasons: rating === "down" ? [...new Set(reasons)] : [],
    comment,
  };
  const result = await c.env.DB.prepare(`INSERT INTO reply_feedback (output_id, rating, reasons, comment)
    SELECT request_id, ?, ?, ? FROM (${eligibleOutput}) WHERE 1
    ON CONFLICT(output_id) DO UPDATE SET rating = excluded.rating, reasons = excluded.reasons,
      comment = excluded.comment, updated_at = unixepoch()`)
    .bind(vote.rating, JSON.stringify(vote.reasons), vote.comment, c.req.param("outputId"), c.get("userId"))
    .run();
  if (!result.meta.changes) return c.json({ error: "Output not found" }, 404);
  const outputId = c.req.param("outputId");
  const traceRow = await c.env.DB.prepare("SELECT backend_trace_id FROM usage_requests WHERE request_id = ? AND user_id = ?")
    .bind(outputId, c.get("userId"))
    .first<{ backend_trace_id: string | null }>();
  if (traceRow?.backend_trace_id) {
    emitLangfuseScore(c.env, c.get("executionCtx")?.waitUntil.bind(c.get("executionCtx")), {
      scoreId: `feedback_${outputId}`,
      traceId: traceRow.backend_trace_id,
      name: "user_feedback",
      value: vote.rating === "up" ? 1 : 0,
      comment: [vote.reasons.join(", "), vote.comment].filter(Boolean).join(" — ") || undefined,
      metadata: {
        rating: vote.rating,
        reasons: vote.reasons.join(",") || "none",
      },
    });
  }
  if (c.env.REPLY_MEMORY_ENABLED === "true") await learnFromVote(c.env.DB, c.get("userId"), outputId);
  return c.json({ feedback: vote });
});

feedbackRoute.delete(path, clerkAuth, async (c) => {
  const output = c.req.param("outputId")!;
  const user = c.get("userId");
  const [eligible] = await c.env.DB.batch([
    c.env.DB.prepare(eligibleOutput).bind(output, user),
    c.env.DB.prepare(`DELETE FROM reply_feedback WHERE output_id IN (${eligibleOutput})`).bind(output, user),
  ]);
  if (!eligible.results.length) return c.json({ error: "Output not found" }, 404);
  if (c.env.REPLY_MEMORY_ENABLED === "true") await learnFromVote(c.env.DB, user, output);
  return c.json({ feedback: null });
});
