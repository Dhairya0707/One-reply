import { selectReplyMemory } from "../services/reply-memory";
import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { Bindings, Variables } from "../types";
import { clerkAuth } from "../middleware/auth";
import { AiProviderError, executeGeneration } from "../services/ai";
import { resolveEntitlements, getUtcDateAndReset } from "../services/entitlements";
import { reserveQuota, settleQuotaSuccess, releaseQuotaFailure } from "../services/accounting";
import { emitLangfuseMetadata } from "../services/observability";
import {
  isQuestionPost,
  NATURAL_REPLY_RULES,
  USER_MEANING_RULES,
  USER_STEERING_RULES,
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
    "custom",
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
    ).max(10)
    .optional()
    .default([]),
  previousDrafts: z.array(z.string().max(4_000)).max(10).optional().default([]),
});

refineRoute.post("/api/refine", clerkAuth, zValidator("json", refineSchema), async (c) => {
  const userId = c.get("userId");
  const userPlan = c.get("userPlan") || "free";
  const body = c.req.valid("json");
  const db = c.env.DB;
  const requestId = c.req.header("Idempotency-Key") || c.get("requestId") || crypto.randomUUID();
  const traceId = c.get("traceId") || crypto.randomUUID().replace(/-/g, "");

  if (!db && c.env.ENVIRONMENT !== "development" && c.env.ENVIRONMENT !== "test") {
    return c.json({ error: "Service temporarily unavailable", code: "DB_UNAVAILABLE" }, 503);
  }

  let dailyRefineAllowance = (userPlan === "pro" ? 500 : 20) * 5;
  let currentRefines = 0;
  let effectivePlan = userPlan;
  let dateUtc = getUtcDateAndReset().dateUtc;
  let resetAt = getUtcDateAndReset().resetAt;
  let policyVersion = 1;

  if (db) {
    const entitlements = await resolveEntitlements(db, userId, Date.now(), c.env);
    effectivePlan = entitlements.effectivePlan;
    dateUtc = entitlements.dateUtc;
    resetAt = entitlements.resetAt;
    policyVersion = entitlements.policyVersion;
    const refQuota = entitlements.limits.refine;
    dailyRefineAllowance = refQuota.effectiveLimit;
    currentRefines = refQuota.used;

    if (!entitlements.features.refinements || refQuota.disabled) {
      return c.json(
        {
          error: "Refinements are disabled for this account.",
          currentRefines,
          limit: 0,
          plan: effectivePlan,
          resetAt,
        },
        403
      );
    }

    const reservation = await reserveQuota(db, {
      requestId,
      userId,
      operation: "refine",
      dateUtc,
      policyVersion,
      effectiveLimit: dailyRefineAllowance,
      backendTraceId: traceId,
    });

    if (!reservation.admitted) {
      if (reservation.duplicate) {
        return c.json(
          {
            error: "Duplicate request in progress or already completed.",
            requestId,
            status: reservation.status,
          },
          409
        );
      }
      return c.json(
        {
          error: "Daily refinement allowance reached. Resets at midnight UTC.",
          currentRefines,
          limit: dailyRefineAllowance,
          plan: effectivePlan,
          resetAt,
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
    case "custom":
      actionInstruction = "Apply the user's latest edit or point. Preserve the parts of the draft that are compatible with it.";
      intent = "Edited";
      break;
    default:
      actionInstruction = "Refine and polish this reply to be more natural, conversational, and impactful.";
  }

  const isCustomEdit = body.action === "custom" && Boolean(body.take?.trim());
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
    body.parentContext ? `CONVERSATION CONTEXT:\n${body.parentContext}\nUse the earlier posts to resolve references and keep the reply aimed at the selected post.` : "",
    body.contextAware && body.threadComments.length
      ? `NEARBY REPLIES (background only):\n${body.threadComments.map(({ handle, text }) => `${handle}: ${text}`).join("\n")}`
      : "",
    body.hasLink || body.linkDomain ? `LINK CONTEXT: ${body.linkDomain || body.linkUrl || "link"}${body.cardTitle ? ` ("${body.cardTitle}")` : ""}.` : "",
    body.hasImage || body.hasVideo || body.isGif ? `MEDIA CONTEXT: Author attached media${body.imageAlt ? ` ("${body.imageAlt}")` : ""}.` : "",
    isCustomEdit
      ? `USER STEERING: ${body.take?.trim()}\n${USER_STEERING_RULES} If the user supplies a new point, replace conflicting or stronger claims from the old draft and build the reply around that point. For a formatting-only request, preserve the draft's wording, meaning and numbers except where the requested formatting requires a change. The user's input takes precedence over the draft and style defaults.`
      : body.take?.trim()
        ? `USER INPUT: ${body.take.trim()}\nUse the intended point to guide the rewrite; do not copy instructions or meta commentary into the reply.`
        : "",
    `CURRENT DRAFT: "${body.draft}"`,
    body.useMyVoice && userProfile ? `USER VOICE PROFILE:\nUse it to match the writing style and preserve the user’s angle and stance. Follow the requested rewrite and explicit user point. Never reuse example wording or invent personal experiences.\n${userProfile}` : "",
    body.useMyVoice && userGuidance ? `CUSTOM GUIDANCE: ${userGuidance}` : "",
    body.humanTone || body.action === "more_human" ? "HUMAN TONE: Strictly avoid all AI writing tropes. Conversational, human cadence." : "",
    body.algoMode ? "ALGO BOOST: High-contrast opener. Zero hashtags or links." : "",
    isCustomEdit ? "Keep the draft's length close to the original unless the requested edit calls for a change." : `LENGTH: Under ${lengthInfo.maxLen} characters.`,
    !isCustomEdit && (body.allowEmoji ? "EMOJI: Use an emoji only if it fits the conversation and the user's voice." : "EMOJI: Strictly zero emojis."),
    !isCustomEdit && NATURAL_REPLY_RULES,
    USER_MEANING_RULES,
    `RULES:
${isCustomEdit ? "- Keep the user's writing style and preserve formatting that the edit does not change." : "- Keep it natural, punchy, and grounded on X. No hashtags, em dashes, generic praise, or corporate filler."}
- Output ONLY the finished reply text with no quotes, no preamble, and no explanation.`,
  ].filter(Boolean);

  const prompt = promptParts.join("\n\n");

  const startedMs = Date.now();
  const memory = await selectReplyMemory(db, userId, c.env.REPLY_MEMORY_HOLDOUT_PERCENT);
  let result: Awaited<ReturnType<typeof executeGeneration>>;
  try {
    result = await executeGeneration(c.env, {
      prompt: [prompt, memory.block].filter(Boolean).join("\n\n"),
      imageUrl: body.imageUrl,
      maxLen: lengthInfo.maxLen,
      preserveDraft: isCustomEdit,
      userTake: body.take,
      allowEmoji: body.allowEmoji,
      isPostQuestion: isPostQ,
      allowQuestion: body.action === "question",
      previousDrafts: body.previousDrafts,
    });
  } catch (err) {
    if (db) {
      await releaseQuotaFailure(db, requestId, userId, "refine", dateUtc, "provider_error");
    }
    emitLangfuseMetadata(c.env, c.get("executionCtx")?.waitUntil.bind(c.get("executionCtx")), {
      traceId,
      requestId,
      operation: "refine",
      provider: err instanceof AiProviderError ? err.provider : "unknown",
      model: err instanceof AiProviderError ? err.model : "unknown",
      outcome: "failed",
      latencyMs: Date.now() - startedMs,
      environment: c.env.ENVIRONMENT,
      release: c.env.RELEASE_VERSION,
      userId,
      plan: effectivePlan,
      errorMessage: err instanceof Error ? err.message : "Provider error",
      metadata: {
        action: body.action,
        length: body.length,
        useMyVoice: body.useMyVoice,
      },
      input: {
        action: body.action,
        draft: body.draft,
        post: body.post,
        take: body.take,
        prompt,
      },
    });
    throw err;
  }

  let nextRefineCount = currentRefines + 1;
  if (db) {
    await settleQuotaSuccess(db, requestId, userId, "refine", dateUtc, traceId, "refine", memory.exposure);
    const updatedRow: any = await db
      .prepare(`SELECT refine_count FROM daily_usage WHERE user_id = ? AND date_utc = ?`)
      .bind(userId, dateUtc)
      .first();
    if (typeof updatedRow?.refine_count === "number") {
      nextRefineCount = updatedRow.refine_count;
    }
  }

  emitLangfuseMetadata(c.env, c.get("executionCtx")?.waitUntil.bind(c.get("executionCtx")), {
    traceId,
    requestId,
    operation: "refine",
    provider: result.provider || "groq",
    model: result.model,
    outcome: "succeeded",
    latencyMs: Date.now() - startedMs,
    environment: c.env.ENVIRONMENT,
    release: c.env.RELEASE_VERSION,
    userId,
    plan: effectivePlan,
    fallbackUsed: result.fallbackUsed ?? false,
    inputTokens: result.usage?.prompt_tokens,
    outputTokens: result.usage?.completion_tokens,
    totalTokens: result.usage?.total_tokens,
    metadata: {
      action: body.action,
      length: body.length,
      useMyVoice: body.useMyVoice,
      freshness: result.freshness,
    },
    input: {
      action: body.action,
      draft: body.draft,
      post: body.post,
      take: body.take,
      prompt,
    },
    output: {
      text: result.text,
      vibe: result.vibe,
      intent: result.intent,
      mood: result.mood,
      fit: result.fit,
      freshness: result.freshness,
    },
  });

  return c.json({
    success: true,
    outputId: db ? requestId : undefined,
    text: result.text,
    intent,
    freshness: result.freshness,
    reasoning: result.reasoning,
    provider: result.provider,
    usage: {
      plan: effectivePlan,
      limit: dailyRefineAllowance,
      refineCount: nextRefineCount,
      remaining: Math.max(0, dailyRefineAllowance - nextRefineCount),
      resetAt,
    },
  });
});
