import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { Bindings, Variables } from "../types";
import { clerkAuth } from "../middleware/auth";
import { executeGeneration } from "../services/ai";
import { assembleReplyPrompt } from "../engine";

export const generateRoute = new Hono<{ Bindings: Bindings; Variables: Variables }>();

const generateSchema = z.object({
  post: z.string().min(1, "Post text is required").max(20_000),
  postAuthor: z.string().max(500).optional(),
  authorHandle: z.string().max(100).optional(),
  cardContext: z.string().max(5_000).nullable().optional(),
  quoteContext: z.string().max(20_000).nullable().optional(),
  parentContext: z.string().max(20_000).nullable().optional(),
  linkUrl: z.string().max(4_000).nullable().optional(),
  linkDomain: z.string().nullable().optional(),
  cardTitle: z.string().nullable().optional(),
  hasLink: z.boolean().optional(),
  hasImage: z.boolean().optional(),
  hasVideo: z.boolean().optional(),
  isGif: z.boolean().optional(),
  imageAlt: z.string().max(2_000).nullable().optional(),
  imageUrl: z.string().max(4_000).nullable().optional(),
  take: z.string().max(2_000).optional(),
  tone: z.string().max(100).optional().default("Friendly"),
  style: z.string().max(100).optional().default("Plain"),
  length: z.string().optional().default("Short"),
  allowEmoji: z.boolean().optional().default(true),
  useMyVoice: z.boolean().optional().default(true),
  tactic: z.string().optional().default("auto"),
  pitch: z.string().optional().default("off"),
  spin: z.string().optional().default("steady"),
  algoMode: z.boolean().optional().default(false),
  humanTone: z.boolean().optional().default(false),
  contextAware: z.boolean().optional().default(true),
  threadComments: z
    .array(
      z.object({
        handle: z.string().max(100),
        name: z.string().max(500).optional(),
        text: z.string().max(5_000),
      })
    ).max(5)
    .optional()
    .default([]),
  previousDrafts: z.array(z.string().max(4_000)).max(10).optional().default([]),
});

generateRoute.post("/api/generate", clerkAuth, zValidator("json", generateSchema), async (c) => {
  const userId = c.get("userId");
  const userPlan = c.get("userPlan") || "free";
  const body = c.req.valid("json");
  const db = c.env.DB;

  // 1. Enforce atomic daily usage allowance
  const freeLimit = parseInt(c.env.FREE_DAILY_LIMIT || "20", 10);
  const proLimit = parseInt(c.env.PRO_DAILY_LIMIT || "500", 10);
  const dailyAllowance = userPlan === "pro" ? proLimit : freeLimit;

  const todayUtc = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
  let currentUsage = 0;

  if (db) {
    const usageRow: any = await db
      .prepare(
        `SELECT generation_count FROM daily_usage 
         WHERE user_id = ? AND date_utc = ?`
      )
      .bind(userId, todayUtc)
      .first();

    currentUsage = usageRow?.generation_count || 0;
    if (currentUsage >= dailyAllowance) {
      return c.json(
        {
          error: "Daily generation allowance reached.",
          currentUsage,
          limit: dailyAllowance,
          plan: userPlan,
          resetAt: `${todayUtc}T23:59:59Z`,
        },
        429
      );
    }
  }

  // 2. Fetch user's stored voice profile and custom guidance if useMyVoice is enabled
  let userProfile = "";
  let userGuidance = "";
  if (body.useMyVoice && db) {
    const voiceRow: any = await db
      .prepare(`SELECT profile_markdown, custom_guidance FROM voice_profiles WHERE user_id = ?`)
      .bind(userId)
      .first();

    if (voiceRow) {
      userProfile = voiceRow.profile_markdown || "";
      userGuidance = voiceRow.custom_guidance || "";
    }
  }

  // 3. Assemble composite prompt using the locked single-pass template
  const { prompt, maxLen, isPostQuestion } = assembleReplyPrompt({
    post: body.post,
    postAuthor: body.postAuthor,
    authorHandle: body.authorHandle,
    cardContext: body.cardContext,
    quoteContext: body.quoteContext,
    parentContext: body.parentContext,
    linkUrl: body.linkUrl,
    linkDomain: body.linkDomain,
    cardTitle: body.cardTitle,
    hasLink: body.hasLink,
    hasImage: body.hasImage,
    hasVideo: body.hasVideo,
    isGif: body.isGif,
    imageAlt: body.imageAlt,
    take: body.take,
    userProfile,
    userGuidance,
    tone: body.tone,
    style: body.style,
    length: body.length,
    allowEmoji: body.allowEmoji,
    useMyVoice: body.useMyVoice,
    tactic: body.tactic,
    pitch: body.pitch,
    spin: body.spin,
    algoMode: body.algoMode,
    humanTone: body.humanTone,
    contextAware: body.contextAware,
    threadComments: body.threadComments,
    previousDrafts: body.previousDrafts,
  });

  // 4. Execute generation with failover and deterministic linting
  const result = await executeGeneration(c.env, {
    prompt,
    imageUrl: body.imageUrl,
    maxLen,
    userTake: body.take,
    allowEmoji: body.allowEmoji,
    isPostQuestion,
    allowQuestion: body.tactic === "question",
    previousDrafts: body.previousDrafts,
  });

  // 5. Atomic increment of successful daily generation in D1
  let nextUsageCount = currentUsage + 1;
  if (db) {
    const updatedRow: any = await db
      .prepare(
        `INSERT INTO daily_usage (user_id, date_utc, generation_count, refine_count)
         VALUES (?, ?, 1, 0)
         ON CONFLICT(user_id, date_utc) 
         DO UPDATE SET generation_count = generation_count + 1
         RETURNING generation_count`
      )
      .bind(userId, todayUtc)
      .first();
    if (typeof updatedRow?.generation_count === "number") {
      nextUsageCount = updatedRow.generation_count;
    }
  }

  return c.json({
    success: true,
    ...result,
    usage: {
      plan: userPlan,
      limit: dailyAllowance,
      generationCount: nextUsageCount,
      remaining: Math.max(0, dailyAllowance - nextUsageCount),
    },
  });
});
