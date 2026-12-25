import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { Bindings, Variables, UserPreferences } from "../types";
import { clerkAuth } from "../middleware/auth";

export const preferencesRoute = new Hono<{ Bindings: Bindings; Variables: Variables }>();

const preferencesSchema = z.object({
  mode: z.enum(["auto", "manual"]).optional(),
  tone: z.string().max(100).optional().default("Friendly"),
  style: z.string().max(100).optional().default("Plain"),
  length: z.string().max(100).optional().default("Short"),
  allowEmoji: z.boolean().optional().default(true),
  useMyVoice: z.boolean().optional().default(true),
  tactic: z.string().max(100).optional().default("auto"),
  pitch: z.string().max(100).optional().default("off"),
  spin: z.string().max(100).optional().default("steady"),
  algoMode: z.boolean().optional().default(false),
  humanTone: z.boolean().optional().default(false),
  contextAware: z.boolean().optional().default(true),
  autoStart: z.boolean().optional().default(false),
});

preferencesRoute.get("/api/preferences", clerkAuth, async (c) => {
  const userId = c.get("userId");
  const db = c.env.DB;

  if (!db) {
    return c.json({
      mode: "auto",
      tone: "Friendly",
      style: "Plain",
      length: "Short",
      allowEmoji: true,
      useMyVoice: true,
      tactic: "auto",
      pitch: "off",
      spin: "steady",
      algoMode: false,
      humanTone: false,
      contextAware: true,
      autoStart: false,
    });
  }

  const row: any = await db
    .prepare(`SELECT * FROM user_preferences WHERE user_id = ?`)
    .bind(userId)
    .first();

  if (!row) {
    return c.json({
      mode: "auto",
      tone: "Friendly",
      style: "Plain",
      length: "Short",
      allowEmoji: true,
      useMyVoice: true,
      tactic: "auto",
      pitch: "off",
      spin: "steady",
      algoMode: false,
      humanTone: false,
      contextAware: true,
      autoStart: false,
    });
  }

  const prefs: UserPreferences = {
    mode: row.reply_mode ?? "manual",
    tone: row.tone,
    style: row.style,
    length: row.length,
    allowEmoji: Boolean(row.allow_emoji),
    useMyVoice: Boolean(row.use_my_voice),
    tactic: row.tactic,
    pitch: row.pitch,
    spin: row.spin,
    algoMode: Boolean(row.algo_mode),
    humanTone: Boolean(row.human_tone),
    contextAware: Boolean(row.context_aware),
    autoStart: Boolean(row.auto_start),
  };

  return c.json(prefs);
});

preferencesRoute.put("/api/preferences", clerkAuth, zValidator("json", preferencesSchema), async (c) => {
  const userId = c.get("userId");
  const body = c.req.valid("json");
  const db = c.env.DB;

  if (!db) return c.json({ error: "Preferences storage is unavailable." }, 503);

  const saved = await db
      .prepare(
        `INSERT INTO user_preferences (
          user_id, tone, style, length, allow_emoji, use_my_voice, tactic, pitch, spin, algo_mode, human_tone, context_aware, auto_start, reply_mode, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, coalesce(?, 'manual'), unixepoch())
        ON CONFLICT(user_id) DO UPDATE SET
          reply_mode = coalesce(?, user_preferences.reply_mode),
          tone = excluded.tone,
          style = excluded.style,
          length = excluded.length,
          allow_emoji = excluded.allow_emoji,
          use_my_voice = excluded.use_my_voice,
          tactic = excluded.tactic,
          pitch = excluded.pitch,
          spin = excluded.spin,
          algo_mode = excluded.algo_mode,
          human_tone = excluded.human_tone,
          context_aware = excluded.context_aware,
          auto_start = excluded.auto_start,
          updated_at = unixepoch() RETURNING reply_mode`
      )
      .bind(
        userId,
        body.tone,
        body.style,
        body.length,
        body.allowEmoji ? 1 : 0,
        body.useMyVoice ? 1 : 0,
        body.tactic,
        body.pitch,
        body.spin,
        body.algoMode ? 1 : 0,
        body.humanTone ? 1 : 0,
        body.contextAware ? 1 : 0,
        body.autoStart ? 1 : 0,
        body.mode ?? null,
        body.mode ?? null
      )
      .first<{ reply_mode: string }>();

  return c.json({
    success: true,
    preferences: { ...body, mode: saved?.reply_mode },
  });
});
