import { eligibleNoteEvidence, runAdaptiveMemoryForUser } from "../services/reply-memory-adaptive";
import { REPLY_MEMORY_LIMIT } from "../services/reply-memory";
import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { clerkAuth } from "../middleware/auth";
import type { Bindings, Variables } from "../types";

export const replyMemoryRoute = new Hono<{ Bindings: Bindings; Variables: Variables }>();

const path = "/api/reply-memory";
const preferenceBody = z.object({ preference: z.string().trim().min(1).max(160) });
const activeAccount = "EXISTS (SELECT 1 FROM users WHERE id = ? AND status = 'active')";

replyMemoryRoute.use(path, clerkAuth);
replyMemoryRoute.use(`${path}/*`, clerkAuth);

const eligibleSuggestions = `SELECT suggestion.revision AS id, suggestion.preference,
    suggestion.operation, suggestion.target_preference_id AS targetPreferenceId,
    suggestion.reason_summary AS reasonSummary, e.queued_at AS queuedAt
  FROM reply_memory_note_suggestions suggestion
  JOIN reply_memory_note_evidence e ON e.revision = suggestion.revision
  JOIN reply_feedback f ON f.output_id = e.output_id
  JOIN reply_memory_settings s ON s.user_id = e.user_id
  JOIN users u ON u.id = e.user_id
  WHERE e.user_id = ? AND ${eligibleNoteEvidence}`;

replyMemoryRoute.get(path, async (c) => {
  const user = c.get("userId");
  const db = c.env.DB;
  const [settings, preferences, suggestions] = await db.batch<{ enabled?: number; learn_from_notes?: number }>([
    db.prepare("SELECT enabled, learn_from_notes FROM reply_memory_settings WHERE user_id = ?").bind(user),
    db.prepare("SELECT id, preference, source FROM reply_memory_preferences WHERE user_id = ? ORDER BY updated_at DESC, id").bind(user),
    db.prepare(`SELECT suggestion.revision AS id, suggestion.preference
      FROM reply_memory_note_suggestions suggestion
      JOIN reply_memory_note_evidence e ON e.revision = suggestion.revision
      JOIN reply_feedback f ON f.output_id = e.output_id
      JOIN reply_memory_settings s ON s.user_id = e.user_id
      JOIN users u ON u.id = e.user_id
      WHERE e.user_id = ? AND ${eligibleNoteEvidence}
      ORDER BY e.queued_at DESC, suggestion.revision LIMIT 5`).bind(user),
  ]);
  c.header("Cache-Control", "private, no-store");
  return c.json({
    enabled: settings.results[0]?.enabled === 1,
    learnFromNotes: settings.results[0]?.learn_from_notes === 1,
    preferences: preferences.results,
    suggestions: suggestions.results,
    limit: REPLY_MEMORY_LIMIT,
  });
});

replyMemoryRoute.get(`${path}/dashboard`, async (c) => {
  const user = c.get("userId");
  const db = c.env.DB;
  const [settings, preferences, suggestions, pendingCount, jobRow] = await db.batch([
    db.prepare("SELECT enabled, learn_from_notes FROM reply_memory_settings WHERE user_id = ?").bind(user),
    db.prepare(`SELECT id, preference, source, updated_at AS updatedAt,
        coalesce(json_array_length(supporting_outputs), 0) AS supportingCount
      FROM reply_memory_preferences WHERE user_id = ? ORDER BY updated_at DESC, id`).bind(user),
    db.prepare(`SELECT s.id, s.preference, s.operation, s.targetPreferenceId,
        p.preference AS targetPreference, s.reasonSummary, s.queuedAt
      FROM (${eligibleSuggestions}) s
      LEFT JOIN reply_memory_preferences p ON p.user_id = ? AND p.id = s.targetPreferenceId
      ORDER BY s.queuedAt DESC, s.id LIMIT 15`).bind(user, user),
    db.prepare(`SELECT count(*) AS total FROM reply_memory_note_evidence e
      JOIN reply_feedback f ON f.output_id = e.output_id
      JOIN reply_memory_settings s ON s.user_id = e.user_id
      JOIN users u ON u.id = e.user_id
      WHERE e.user_id = ? AND ${eligibleNoteEvidence} AND e.processed_at IS NULL AND e.attempts < 3`).bind(user),
    db.prepare("SELECT available_at AS availableAt FROM reply_memory_note_jobs WHERE user_id = ?").bind(user),
  ]);

  const settingsRow = settings.results[0] as { enabled?: number; learn_from_notes?: number } | undefined;
  const pending = pendingCount.results[0] as { total?: number } | undefined;
  const job = jobRow.results[0] as { availableAt?: number } | undefined;
  c.header("Cache-Control", "private, no-store");
  return c.json({
    enabled: settingsRow?.enabled === 1,
    learnFromNotes: settingsRow?.learn_from_notes === 1,
    limit: REPLY_MEMORY_LIMIT,
    pendingNoteCount: pending?.total ?? 0,
    nextScheduledAt: job?.availableAt ?? null,
    preferences: preferences.results,
    suggestions: suggestions.results,
  });
});

replyMemoryRoute.post(`${path}/analyze`, async (c) => {
  const user = c.get("userId");
  const settings = await c.env.DB.prepare(
    "SELECT enabled, learn_from_notes FROM reply_memory_settings WHERE user_id = ?",
  ).bind(user).first<{ enabled: number; learn_from_notes: number }>();

  if (c.env.REPLY_MEMORY_ENABLED !== "true") return c.json({ error: "Reply Memory is paused." }, 409);
  if (settings?.enabled !== 1 || settings?.learn_from_notes !== 1) {
    return c.json({ error: "Enable Reply Memory and Learn from feedback notes first." }, 409);
  }

  try {
    const summary = await runAdaptiveMemoryForUser(c.env, user, { force: true });
    return c.json(summary);
  } catch {
    return c.json({ error: "Could not analyze feedback notes right now. Please try again shortly." }, 502);
  }
});

const settingsBody = z.object({ enabled: z.boolean().optional(), learnFromNotes: z.boolean().optional() })
  .refine(value => value.enabled !== undefined || value.learnFromNotes !== undefined);

replyMemoryRoute.put(path, zValidator("json", settingsBody), async (c) => {
  const user = c.get("userId");
  const { enabled, learnFromNotes } = c.req.valid("json");
  const enabledFlag = enabled === undefined ? null : Number(enabled);
  const notesFlag = learnFromNotes === undefined ? null : Number(learnFromNotes);
  const result = await c.env.DB.prepare(`INSERT INTO reply_memory_settings
      (user_id, enabled, evidence_after, learn_from_notes)
    SELECT ?, coalesce(?, 0), ?, coalesce(?, 0) WHERE ${activeAccount}
    ON CONFLICT(user_id) DO UPDATE SET
      enabled = coalesce(?, enabled),
      learn_from_notes = coalesce(?, learn_from_notes),
      evidence_after = CASE WHEN enabled <> coalesce(?, enabled) THEN excluded.evidence_after ELSE evidence_after END,
      note_learning_version = note_learning_version + CASE
        WHEN enabled <> coalesce(?, enabled) OR learn_from_notes <> coalesce(?, learn_from_notes) THEN 1 ELSE 0 END
    RETURNING enabled, learn_from_notes`)
    .bind(user, enabledFlag, Date.now(), notesFlag, user,
      enabledFlag, notesFlag, enabledFlag, enabledFlag, notesFlag)
    .first<{ enabled: number; learn_from_notes: number }>();
  return c.json({ enabled: result?.enabled === 1, learnFromNotes: result?.learn_from_notes === 1 });
});

replyMemoryRoute.post(`${path}/preferences`, zValidator("json", preferenceBody), async (c) => {
  const user = c.get("userId");
  const { preference } = c.req.valid("json");
  const id = crypto.randomUUID();
  const result = await c.env.DB.prepare(`INSERT INTO reply_memory_preferences (user_id, id, preference)
    SELECT ?, ?, ? WHERE ${activeAccount}
      AND (SELECT count(*) FROM reply_memory_preferences WHERE user_id = ?) < ?
      AND NOT EXISTS (SELECT 1 FROM reply_memory_preferences WHERE user_id = ? AND lower(preference) = lower(?))`)
    .bind(user, id, preference, user, user, REPLY_MEMORY_LIMIT, user, preference).run();
  if (!result.meta.changes) return c.json({ error: "Preference already saved or memory is full." }, 409);
  return c.json({ id, preference, source: "manual" }, 201);
});

replyMemoryRoute.put(`${path}/preferences/:id`, zValidator("json", preferenceBody), async (c) => {
  const user = c.get("userId");
  const id = c.req.param("id");
  const { preference } = c.req.valid("json");
  const result = await c.env.DB.prepare(`UPDATE reply_memory_preferences
    SET preference = ?, source = 'manual', supporting_outputs = NULL, updated_at = unixepoch()
    WHERE user_id = ? AND id = ? AND ${activeAccount}
      AND NOT EXISTS (SELECT 1 FROM reply_memory_preferences
        WHERE user_id = ? AND id <> ? AND lower(preference) = lower(?))`)
    .bind(preference, user, id, user, user, id, preference).run();
  if (!result.meta.changes) return c.json({ error: "Preference unavailable or already saved." }, 409);
  return c.json({ id, preference, source: "manual" });
});

replyMemoryRoute.delete(`${path}/preferences/:id`, async (c) => {
  const user = c.get("userId");
  const id = c.req.param("id");
  const db = c.env.DB;
  await db.batch([
    db.prepare(`INSERT INTO reply_memory_removals (user_id, preference_id, evidence_after)
      SELECT user_id, id, ? FROM reply_memory_preferences WHERE user_id = ? AND id = ?
        AND id LIKE 'style-%' AND ${activeAccount}
      ON CONFLICT(user_id, preference_id) DO UPDATE SET evidence_after = excluded.evidence_after`)
      .bind(Date.now(), user, id, user),
    db.prepare(`UPDATE reply_memory_settings SET note_learning_version = note_learning_version + 1
      WHERE user_id = ? AND EXISTS (SELECT 1 FROM reply_memory_preferences WHERE user_id = ? AND id = ?)`)
      .bind(user, user, id),
    db.prepare(`DELETE FROM reply_memory_preferences WHERE user_id = ? AND id = ? AND ${activeAccount}`).bind(user, id, user),
  ]);
  return c.json({ success: true });
});

replyMemoryRoute.post(`${path}/suggestions/:id`, async (c) => {
  const db = c.env.DB;
  const user = c.get("userId");
  const suggestionId = c.req.param("id");

  const candidate = await db.prepare(`${eligibleSuggestions} AND suggestion.revision = ?`)
    .bind(user, suggestionId)
    .first<{
      id: string;
      preference: string;
      operation: "propose" | "merge" | "conflict";
      targetPreferenceId: string | null;
    }>();

  if (!candidate) {
    return c.json({ error: "Suggestion unavailable, already saved, or memory is full." }, 409);
  }

  if ((candidate.operation === "merge" || candidate.operation === "conflict") && candidate.targetPreferenceId) {
    const [updated] = await db.batch([
      db.prepare(`UPDATE reply_memory_preferences
        SET preference = ?, source = 'manual', supporting_outputs = NULL, updated_at = unixepoch()
        WHERE user_id = ? AND id = ?
          AND NOT EXISTS (SELECT 1 FROM reply_memory_preferences
            WHERE user_id = ? AND id <> ? AND lower(trim(preference)) = lower(?))`)
        .bind(candidate.preference, user, candidate.targetPreferenceId, user, candidate.targetPreferenceId, candidate.preference),
      db.prepare("DELETE FROM reply_memory_note_suggestions WHERE revision = ?").bind(suggestionId),
    ]);
    if (updated.meta.changes) return c.json({ success: true, updatedId: candidate.targetPreferenceId }, 200);
  }

  const preferenceId = `confirmed-${suggestionId}`;
  const [saved] = await db.batch([
    db.prepare(`INSERT INTO reply_memory_preferences (user_id, id, preference)
      SELECT ?, ?, candidate.preference FROM (${eligibleSuggestions} AND suggestion.revision = ?) candidate
      WHERE (SELECT count(*) FROM reply_memory_preferences WHERE user_id = ?) < ?
        AND NOT EXISTS (SELECT 1 FROM reply_memory_preferences
          WHERE user_id = ? AND lower(trim(preference)) = lower(candidate.preference))`)
      .bind(user, preferenceId, user, suggestionId, user, REPLY_MEMORY_LIMIT, user),
    db.prepare(`DELETE FROM reply_memory_note_suggestions WHERE revision = ?
      AND EXISTS (SELECT 1 FROM reply_memory_preferences WHERE user_id = ? AND id = ?)`)
      .bind(suggestionId, user, preferenceId),
  ]);
  if (!saved.meta.changes) return c.json({ error: "Suggestion unavailable, already saved, or memory is full." }, 409);
  return c.json({ success: true, id: preferenceId }, 201);
});

replyMemoryRoute.delete(`${path}/suggestions/:id`, async (c) => {
  await c.env.DB.prepare(`DELETE FROM reply_memory_note_suggestions WHERE revision = ?
    AND EXISTS (SELECT 1 FROM reply_memory_note_evidence WHERE user_id = ? AND revision = ?)`)
    .bind(c.req.param("id"), c.get("userId"), c.req.param("id")).run();
  return c.json({ success: true });
});

replyMemoryRoute.delete(path, async (c) => {
  const user = c.get("userId");
  const db = c.env.DB;
  await db.batch([
    db.prepare(`UPDATE reply_memory_settings SET evidence_after = ?, note_learning_version = note_learning_version + 1 WHERE user_id = ? AND ${activeAccount}`)
      .bind(Date.now(), user, user),
    db.prepare(`DELETE FROM reply_memory_preferences WHERE user_id = ? AND ${activeAccount}`).bind(user, user),
    db.prepare(`DELETE FROM reply_memory_note_suggestions WHERE revision IN (
      SELECT revision FROM reply_memory_note_evidence WHERE user_id = ?
    )`).bind(user),
  ]);
  return c.json({ success: true });
});
