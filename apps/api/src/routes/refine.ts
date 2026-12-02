import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { Bindings, Variables } from "../types";
import { clerkAuth } from "../middleware/auth";
import { executeGeneration } from "../services/ai";
import {
  isQuestionPost,
  resolveLengthConstraints,
} from "../engine";

export const refineRoute = new Hono<{ Bindings: Bindings; Variables: Variables }>();

const refineSchema = z.object({
  draft: z.string().min(1, "Draft is required").max(4_000),
  action: z.enum([
    "shorter",
    "punchier",
    "more_human",
    "humanize",
    "bolder",
    "witty",
    "softer_pitch",
    "question",
  ]),
  post: z.string().max(20_000).optional().default(""),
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
  length: z.string().optional().default("Short"),
  allowEmoji: z.boolean().optional().default(true),
  useMyVoice: z.boolean().optional().default(true),
  algoMode: z.boolean().optional().default(false),
  humanTone: z.boolean().optional().default(false),
  contextAware: z.boolean().optional().default(true),
  threadComments: z
    .array(
      z.object({
        handle: z.string(),
        name: z.string().optional(),
        text: z.string(),
      })
    )
    .optional()
    .default([]),
  previousDrafts: z.array(z.string().max(4_000)).max(10).optional().default([]),
});

refineRoute.post("/api/refine", clerkAuth, zValidator("json", refineSchema), async (c) => {
  const userId = c.get("userId");
  const userPlan = c.get("userPlan") || "free";
  const body = c.req.valid("json");
  const db = c.env.DB;

  // Fair-use refinement limits (5x generation allowance to prevent automated bot exhaustion)
  const freeLimit = parseInt(c.env.FREE_DAILY_LIMIT || "20", 10) * 5;
  const proLimit = parseInt(c.env.PRO_DAILY_LIMIT || "500", 10) * 5;
  const dailyRefineAllowance = userPlan === "pro" ? proLimit : freeLimit;
  const todayUtc = new Date().toISOString().slice(0, 10);

  if (db) {
    const usageRow: any = await db
      .prepare(`SELECT refine_count FROM daily_usage WHERE user_id = ? AND date_utc = ?`)
      .bind(userId, todayUtc)
      .first();

    const currentRefines = usageRow?.refine_count || 0;
    if (currentRefines >= dailyRefineAllowance) {
      return c.json(
        {
          error: "Daily refinement allowance reached. Resets at midnight UTC.",
          currentRefines,
          limit: dailyRefineAllowance,
          plan: userPlan,
          resetAt: `${todayUtc}T23:59:59Z`,
        },
        429
      );
    }
  }

  let actionInstruction = "";
  let intent = "Refined";
  switch (body.action) {
    case "shorter":
      actionInstruction = "Cut this draft noticeably shorter. Keep only the sharpest core thought (under 95 characters).";
      intent = "Shorter";
      break;
    case "punchier":
      actionInstruction = "Rewrite punchier: stronger active verbs, zero throat-clearing, start right on the take.";
      intent = "Punchier";
      break;
    case "more_human":
    case "humanize":
      actionInstruction = "Rewrite to sound completely human, like a real person typing quickly on their phone. Strip any AI stiffness.";
      intent = "More Human";
      break;
    case "bolder":
      actionInstruction = "Rewrite bolder and higher conviction. Clear, confident contrarian or peer take.";
      intent = "Bolder";
      break;
    case "witty":
      actionInstruction = "Add light dry humor, playful irony, or subtle deadpan banter off their premise.";
      intent = "Witty";
      break;
    case "softer_pitch":
      actionInstruction = "Soften any promotional feel. Warm, genuine value first with zero hard pitch.";
      intent = "Softer Pitch";
      break;
    case "question":
      actionInstruction = "End with or turn into one sharp, genuine question that naturally invites the author to reply.";
      intent = "Question";
      break;
    default:
      actionInstruction = "Refine and polish this reply to be more natural, conversational, and impactful.";
  }

  const isPostQ = isQuestionPost(body.post);
  const lengthInfo = resolveLengthConstraints(body.length, isPostQ && body.action !== "question");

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

  const promptParts = [
    "You are an expert X (Twitter) reply editor. Rewrite the draft according to the instruction.",
    `REWRITE INSTRUCTION: ${actionInstruction}`,
    `ORIGINAL POST: "${body.post || ""}"${body.authorHandle ? ` by @${body.authorHandle}` : ""}${body.quoteContext ? ` (Quoting: "${body.quoteContext}")` : ""}`,
    body.parentContext ? `CONVERSATION CONTEXT: Replying under ${body.parentContext}.` : "",
    body.hasLink || body.linkDomain ? `LINK CONTEXT: ${body.linkDomain || body.linkUrl || "link"}${body.cardTitle ? ` ("${body.cardTitle}")` : ""}.` : "",
    body.hasImage || body.hasVideo || body.isGif ? `MEDIA CONTEXT: Author attached media${body.imageAlt ? ` ("${body.imageAlt}")` : ""}.` : "",
    body.take && body.take.trim() ? `USER INPUT: ${body.take.trim()}\nUse the intended point to guide the rewrite; do not copy instructions or meta commentary into the reply.` : "",
    `CURRENT DRAFT: "${body.draft}"`,
    body.useMyVoice && userProfile ? `USER VOICE PROFILE:\nUse it to match the writing style and preserve the user’s angle and stance. Follow the requested rewrite and explicit user point. Never reuse example wording or invent personal experiences.\n${userProfile}` : "",
    body.useMyVoice && userGuidance ? `CUSTOM GUIDANCE: ${userGuidance}` : "",
    body.humanTone || body.action === "more_human" ? "HUMAN TONE: Strictly avoid all AI writing tropes. Conversational, human cadence." : "",
    body.algoMode ? "ALGO BOOST: High-contrast opener. Zero hashtags or links." : "",
    `LENGTH: Under ${lengthInfo.maxLen} characters.`,
    body.allowEmoji ? "EMOJI: Use an emoji only if it fits the conversation and the user's voice." : "EMOJI: Strictly zero emojis.",
    `RULES:
- Keep it natural, punchy, and grounded on X.
- No hashtags. No em dashes. No generic praise or corporate filler.
- Output ONLY the finished reply text with no quotes, no preamble, and no explanation.`,
  ].filter(Boolean);

  const prompt = promptParts.join("\n\n");

  const result = await executeGeneration(c.env, {
    prompt,
    imageUrl: body.imageUrl,
    maxLen: lengthInfo.maxLen,
    userTake: body.take,
    allowEmoji: body.allowEmoji,
    isPostQuestion: isPostQ,
    allowQuestion: body.action === "question",
    previousDrafts: body.previousDrafts,
  });

  // Track refinement usage for operational cost control
  if (db) {
    const todayUtc = new Date().toISOString().slice(0, 10);
    await db
      .prepare(
        `INSERT INTO daily_usage (user_id, date_utc, generation_count, refine_count)
         VALUES (?, ?, 0, 1)
         ON CONFLICT(user_id, date_utc) 
         DO UPDATE SET refine_count = refine_count + 1`
      )
      .bind(userId, todayUtc)
      .run();
  }

  return c.json({
    success: true,
    text: result.text,
    intent,
    freshness: result.freshness,
    reasoning: result.reasoning,
    provider: result.provider,
  });
});
