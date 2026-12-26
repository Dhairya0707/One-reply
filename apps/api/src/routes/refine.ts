import { applyVideoPolicy } from "../services/video-policy";
import { selectReplyMemory } from "../services/reply-memory";
import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { Bindings, Variables } from "../types";
import { clerkAuth } from "../middleware/auth";
import { AiProviderError, executeGeneration } from "../services/ai";
import { resolveEntitlements, getUtcDateAndReset } from "../services/entitlements";
import { reserveQuota, settleQuotaSuccess, releaseQuotaFailure, recordAiAttempts } from "../services/accounting";
import {
  buildLiveWebSearchStep,
  buildReplyMemoryStep,
  buildVideoResolveStep,
  canLogContent, emitLangfuseMetadata,
  type TelemetrySpanStep,
} from "../services/observability";
import { resolveXVideoAsset } from "../services/x-video";
import { isLiveWebSearchEnabled, searchLiveWeb } from "../services/web-search";
import {
  formatReplySources,
  isQuestionPost,
  NATURAL_REPLY_RULES,
  MEDIA_PREMISE_RULES,
  PLAY_ALONG_RULE,
  CODED_REPLY_RULE,
  USER_MEANING_RULES,
  USER_STEERING_RULES,
  resolveLengthConstraints,
  prepareVoiceProfile,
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
  postId: z.string().max(100).nullable().optional(),
  postUrl: z.string().max(1_000).nullable().optional(),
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
  imageUrl: z.string().max(16_000).nullable().optional(),
  imageUrls: z.array(z.string().max(16_000)).max(3).optional(),
  videoUrl: z.string().max(4_000).nullable().optional(),
  videoTranscript: z.string().max(4_000).nullable().optional(),
  videoDurationSec: z.number().min(0).max(36_000).nullable().optional(),
  take: z.string().max(2_000).optional(),
  length: z.string().optional().default("Short"),
  allowEmoji: z.boolean().optional().default(true),
  useMyVoice: z.boolean().optional().default(true),
  algoMode: z.boolean().optional().default(false),
  humanTone: z.boolean().optional().default(false),
  contextAware: z.boolean().optional().default(true),
  liveWeb: z.boolean().optional().default(false),
  postTimestamp: z.string().max(100).nullable().optional(),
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
  const { body, videoNote } = applyVideoPolicy(c.req.valid("json"), c.env.VIDEO_ANALYSIS_ENABLED);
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
      actionInstruction = "Make it genuinely funny and quick-witted: lean into the comedic premise, relatable human truth, or playful irony off what happens in the post or video/meme—skip cheesy puns or dry literal summaries.";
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
  const lengthInfo = resolveLengthConstraints(body.length, isPostQ && body.action !== "question", body.post);
  const effectiveAllowEmoji = isCustomEdit
    ? (/\b(?:no|without|zero|remove|drop|strip)\s+(?:any\s+)?emojis?\b/i.test(body.take || "")
        ? false
        : /\b(?:add|use|include|with|put)\b[^.!?\n]*\bemojis?\b|\p{Extended_Pictographic}/iu.test(body.take || "")
          ? true
          : body.allowEmoji)
    : body.allowEmoji;
  const effectiveMaxLen = isCustomEdit ? 280 : lengthInfo.maxLen;
  const effectiveAllowQuestion = isCustomEdit || body.action === "question";

  const voiceTask = body.useMyVoice && db
    ? db.prepare("SELECT profile_markdown, custom_guidance FROM voice_profiles WHERE user_id = ?")
        .bind(userId).first<{ profile_markdown: string; custom_guidance: string }>()
    : Promise.resolve(null);

  const startedMs = Date.now();
  const logContent = canLogContent(c.env);
  const webTask = body.liveWeb && isLiveWebSearchEnabled(c.env)
    ? searchLiveWeb(c.env, {
        postId: body.postId,
        post: body.post,
        quoteContext: body.quoteContext,
        cardTitle: body.cardTitle,
        linkDomain: body.linkDomain,
        linkUrl: body.linkUrl,
        take: body.take,
      })
    : Promise.resolve(null);

  const memoryStartMs = Date.now();
  const memoryTask = selectReplyMemory(
    c.env.REPLY_MEMORY_ENABLED === "true" ? db : undefined,
    userId,
    c.env.REPLY_MEMORY_HOLDOUT_PERCENT,
    [body.post, body.draft, body.take].filter(Boolean).join("\n"),
  ).then(memory => ({ memory, memoryEndMs: Date.now() }));

  const videoResolveStartMs = Date.now();
  const videoTask = ((body.hasVideo || body.isGif)
    ? resolveXVideoAsset({
        postId: body.postId,
        postUrl: body.postUrl,
        existingVideoUrl: body.videoUrl,
      })
    : Promise.resolve({ videoUrl: body.videoUrl || null, durationSec: null })
  ).then(resolvedVideo => ({ resolvedVideo, videoResolveEndMs: Date.now() }));
  const [{ memory, memoryEndMs }, { resolvedVideo, videoResolveEndMs }, webSearch, voice] =
    await Promise.all([memoryTask, videoTask, webTask, voiceTask]).catch(async error => {
      if (db) await releaseQuotaFailure(db, requestId, userId, "refine", dateUtc, "context_error");
      throw error;
    });
  const userProfile = voice?.profile_markdown || "";
  const userGuidance = voice?.custom_guidance || "";
  if (c.req.raw.signal.aborted) {
    if (db) await releaseQuotaFailure(db, requestId, userId, "refine", dateUtc, "client_cancelled");
    return c.body(null, 204);
  }
  const effectiveVideoUrl = resolvedVideo.videoUrl;
  const effectiveVideoDurationSec = body.videoDurationSec ?? resolvedVideo.durationSec;
  const telemetrySteps: TelemetrySpanStep[] = [];

  const memoryStep = buildReplyMemoryStep({
    startedAtMs: memoryStartMs,
    endedAtMs: memoryEndMs,
    exposure: memory.exposure,
    block: memory.block,
    hasContext: Boolean(body.post || body.draft || body.take),
    logContent,
  });
  if (memoryStep) telemetrySteps.push(memoryStep);

  if (body.hasVideo || body.isGif) {
    telemetrySteps.push(buildVideoResolveStep({
      startedAtMs: videoResolveStartMs,
      endedAtMs: videoResolveEndMs,
      postId: body.postId,
      clientVideoUrl: body.videoUrl,
      resolvedVideoUrl: effectiveVideoUrl,
      durationSec: effectiveVideoDurationSec,
      logContent,
    }));
  }

  if (webSearch && webSearch.outcome !== "skipped") {
    telemetrySteps.push(buildLiveWebSearchStep({ webSearch, logContent }));
  }

  const sessionId = body.postId ? `x_${body.postId}` : undefined;
  const mediaTag = body.isGif ? "gif" : body.hasVideo ? "video" : body.hasImage ? "image" : "text";
  const liveWebUsed = Boolean(webSearch?.used && webSearch.contextBlock);
  const promptVersion = "refine-v8";

  const todayIso = new Date().toISOString().slice(0, 10);
  const postDatePart = body.postTimestamp ? ` | POST DATE: ${String(body.postTimestamp).slice(0, 10)}` : "";

  const priorAlternatives = (body.previousDrafts || [])
    .map((d) => d.trim())
    .filter((d) => d && d !== body.draft.trim())
    .slice(-3);

  const emojiPattern = /(?:\p{Extended_Pictographic}[\uFE0F\p{Emoji_Modifier}]*(?:\u200D\p{Extended_Pictographic}[\uFE0F\p{Emoji_Modifier}]*)*)/gu;
  const takeEmojis = new Set((body.take || "").match(emojiPattern) || []);
  const repeatedEmojis = [...new Set(
    [body.draft, ...priorAlternatives]
      .flatMap((s) => s.match(emojiPattern) || [])
      .filter((e) => !takeEmojis.has(e)),
  )].slice(0, 6);

  const promptParts = [
    "You are an expert X (Twitter) reply editor. Rewrite the draft according to the instruction.",
    `CURRENT DATE: ${todayIso}${postDatePart}.`,
    `REWRITE INSTRUCTION: ${actionInstruction}`,
    formatReplySources({
      ...body,
      threadComments: body.contextAware ? body.threadComments : undefined,
    }),
    body.hasLink || body.linkDomain ? `LINK CONTEXT: ${body.linkDomain || body.linkUrl || "link"}${body.cardTitle ? ` ("${body.cardTitle}")` : ""}.` : "",
    body.hasImage || body.hasVideo || body.isGif
      ? `MEDIA CONTEXT: Author attached ${body.isGif ? "a GIF clip" : body.hasVideo ? "a video (watch the entire clip from start to finish including cuts, reactions, on-screen text, and spoken audio)" : "media"}${body.imageAlt ? ` ("${body.imageAlt}")` : ""}.${body.videoTranscript?.trim() ? ` VIDEO CAPTIONS/SPEECH: ${JSON.stringify(body.videoTranscript.trim().slice(0, 600))}.` : ""} ${MEDIA_PREMISE_RULES} Use this understanding only within the scope of the requested edit.`
      : "",
    webSearch?.contextBlock || "",
    isCustomEdit
      ? `USER STEERING: ${body.take?.trim()}\n${USER_STEERING_RULES} The user's latest instruction always takes top priority over saved reply settings (emoji, tone, length, or question toggles). If the user supplies a new point, replace conflicting or stronger claims from the old draft and build the reply around that point. For a targeted edit (such as adding an emoji, tweaking tone, or trimming), preserve the existing draft's wording and meaning except where the requested change applies.`
      : body.take?.trim()
        ? `USER INPUT: ${body.take.trim()}\nUse the intended point to guide the rewrite; do not copy instructions or meta commentary into the reply.`
        : "",
    `CURRENT DRAFT: "${body.draft}"`,
    priorAlternatives.length
      ? `AVOID REPEATING PREVIOUS VERSIONS: Write a noticeably fresh wording/angle distinct from these earlier tries: ${JSON.stringify(priorAlternatives)}`
      : "",
    body.useMyVoice && userProfile ? `USER VOICE PROFILE:\nMatch rhythm and decision habits while following the requested rewrite. Do not copy sample wording or pull in topics this post did not ask about.\n${prepareVoiceProfile(userProfile)}` : "",
    body.useMyVoice && userGuidance ? `CUSTOM GUIDANCE: ${userGuidance}` : "",
    body.humanTone || body.action === "more_human" ? "HUMAN TONE: Strictly avoid all AI writing tropes. Conversational, human cadence." : "",
    body.algoMode ? "ALGO BOOST: High-contrast opener. Zero hashtags or links." : "",
    isCustomEdit ? "Keep the draft's length close to the original unless the requested edit calls for a change." : `LENGTH: Under ${lengthInfo.maxLen} characters.`,
    !isCustomEdit && (body.allowEmoji
      ? `EMOJI: Use an emoji only if it fits the conversation and the user's voice.${repeatedEmojis.length ? ` Do not blindly keep or repeat ${repeatedEmojis.join(" ")} from the current draft—drop it or swap it only if another fits the new tone.` : ""}`
      : "EMOJI: Strictly zero emojis."),
    isCustomEdit && effectiveAllowEmoji !== false && priorAlternatives.length > 0 && repeatedEmojis.length > 0
      ? `EMOJI VARIATION: Previous versions already used ${repeatedEmojis.join(" ")}. Do not repeat the same emoji—drop it or pick a different fitting one unless the user asked for it.`
      : "",
    !isCustomEdit && NATURAL_REPLY_RULES,
    body.action === "witty" && !isPostQ && !body.take?.trim() && `${PLAY_ALONG_RULE}\n${CODED_REPLY_RULE}`,
    USER_MEANING_RULES,
    memory.block,
    `RULES:
${isCustomEdit ? "- Keep the user's writing style and preserve formatting that the edit does not change." : "- Keep it natural, punchy, and grounded on X. No hashtags, em dashes, generic praise, or corporate filler."}
- Output ONLY the finished reply text with no quotes, no preamble, and no explanation.`,
  ].filter(Boolean);

  const prompt = promptParts.join("\n\n");

  const sourceContext = [
    body.post,
    body.quoteContext,
    body.parentContext,
    body.cardContext,
    body.cardTitle,
    webSearch?.contextBlock,
  ].filter(Boolean).join("\n");
  let result: Awaited<ReturnType<typeof executeGeneration>>;
  try {
    result = await executeGeneration(c.env, {
      signal: c.req.raw.signal,
      prompt: videoNote ? prompt + "\n" + videoNote : prompt,
      post: body.post,
      threadComments: body.contextAware ? body.threadComments : undefined,
      sourceContext,
      imageUrl: body.imageUrl,
      imageUrls: body.imageUrls,
      videoUrl: effectiveVideoUrl,
      hasVideo: body.hasVideo,
      isGif: body.isGif,
      liveWebUsed,
      tone: body.action === "witty" ? "Witty" : undefined,
      maxLen: effectiveMaxLen,
      preserveDraft: isCustomEdit,
      userTake: body.take,
      allowEmoji: effectiveAllowEmoji,
      isPostQuestion: isPostQ,
      allowQuestion: effectiveAllowQuestion,
      regenerate: priorAlternatives.length > 0,
      temperature: priorAlternatives.length > 0 ? 0.85 : undefined,
      previousDrafts: body.previousDrafts,
    });
  } catch (err) {
    const failedAttempts = err instanceof AiProviderError ? err.attempts : [];
    if (db) {
      await releaseQuotaFailure(db, requestId, userId, "refine", dateUtc, "provider_error");
      await recordAiAttempts(db, requestId, promptVersion, failedAttempts);
    }
    emitLangfuseMetadata(c.env, c.get("executionCtx")?.waitUntil.bind(c.get("executionCtx")), {
      traceId,
      requestId,
      operation: "refine",
      provider: err instanceof AiProviderError ? err.provider : "unknown",
      model: err instanceof AiProviderError ? err.model : "unknown",
      outcome: "failed",
      latencyMs: Date.now() - startedMs,
      startedAtMs: startedMs,
      endedAtMs: Date.now(),
      environment: c.env.ENVIRONMENT,
      release: c.env.RELEASE_VERSION,
      userId,
      plan: effectivePlan,
      sessionId,
      promptVersion,
      tags: [mediaTag, body.action, ...(liveWebUsed ? ["live-web"] : []), "failed", ...(failedAttempts.length > 1 ? ["fallback"] : [])],
      fallbackUsed: failedAttempts.length > 1,
      errorMessage: err instanceof Error ? err.message : "Provider error",
      attempts: failedAttempts,
      steps: telemetrySteps.length ? telemetrySteps : undefined,
      metadata: {
        action: body.action,
        length: body.length,
        useMyVoice: body.useMyVoice,
        hasVideo: Boolean(body.hasVideo),
        isGif: Boolean(body.isGif),
        hasImage: Boolean(body.hasImage),
        videoResolved: Boolean(effectiveVideoUrl),
        liveWebRequested: Boolean(body.liveWeb),
        liveWebUsed,
      },
      input: {
        action: body.action,
        draft: body.draft,
        post: body.post,
        take: body.take,
        imageUrl: body.imageUrl,
        imageUrls: body.imageUrls,
        videoUrl: effectiveVideoUrl,
      },
    });
    throw err;
  }

  if (c.req.raw.signal.aborted) {
    if (db) await releaseQuotaFailure(db, requestId, userId, "refine", dateUtc, "client_cancelled");
    return c.body(null, 204);
  }

  let nextRefineCount = currentRefines + 1;
  if (db) {
    await settleQuotaSuccess(db, requestId, userId, "refine", dateUtc, traceId, "refine", memory.exposure);
    await recordAiAttempts(db, requestId, promptVersion, result.attempts);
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
    startedAtMs: startedMs,
    endedAtMs: Date.now(),
    environment: c.env.ENVIRONMENT,
    release: c.env.RELEASE_VERSION,
    userId,
    plan: effectivePlan,
    sessionId,
    promptVersion,
    tags: [mediaTag, body.action, ...(liveWebUsed ? ["live-web"] : []), result.provider, ...(result.fallbackUsed ? ["fallback"] : [])],
    fallbackUsed: result.fallbackUsed ?? false,
    inputTokens: result.usage?.prompt_tokens,
    outputTokens: result.usage?.completion_tokens,
    totalTokens: result.usage?.total_tokens,
    attempts: result.attempts,
    steps: telemetrySteps.length ? telemetrySteps : undefined,
    metadata: {
      action: body.action,
      length: body.length,
      useMyVoice: body.useMyVoice,
      freshness: body.previousDrafts?.length ? result.freshness : undefined,
      qualityFlags: result.qualityFlags?.join(","),
      hasVideo: Boolean(body.hasVideo),
      isGif: Boolean(body.isGif),
      hasImage: Boolean(body.hasImage),
      videoResolved: Boolean(effectiveVideoUrl),
      liveWebRequested: Boolean(body.liveWeb),
      liveWebUsed,
    },
    input: {
      action: body.action,
      draft: body.draft,
      post: body.post,
      take: body.take,
      imageUrl: body.imageUrl,
      imageUrls: body.imageUrls,
      videoUrl: effectiveVideoUrl,
    },
    output: {
      text: result.text,
      vibe: result.vibe,
      intent: result.intent,
      mood: result.mood,
      fit: result.fit,
      reasoning: result.reasoning || undefined,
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
