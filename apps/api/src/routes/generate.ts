import { applyVideoPolicy } from "../services/video-policy";
import { selectReplyMemory } from "../services/reply-memory";
import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { Bindings, Variables } from "../types";
import { clerkAuth } from "../middleware/auth";
import { AiProviderError, executeGeneration } from "../services/ai";
import { assembleReplyPrompt, missingMediaCaption } from "../engine";
import { resolveXVideoAsset } from "../services/x-video";
import { isLiveWebSearchEnabled, searchLiveWeb } from "../services/web-search";
import { resolveEntitlements, getUtcDateAndReset } from "../services/entitlements";
import { reserveQuota, settleQuotaSuccess, releaseQuotaFailure, logAiAttempts } from "../services/accounting";
import {
  buildLiveWebSearchStep,
  buildReplyMemoryStep,
  buildVideoResolveStep,
  canLogContent, emitLangfuseMetadata,
  type TelemetrySpanStep,
} from "../services/observability";

export const generateRoute = new Hono<{ Bindings: Bindings; Variables: Variables }>();

const generateSchema = z.object({
  mode: z.enum(["auto", "manual"]).default("manual"),
  postId: z.string().max(100).nullable().optional(),
  postUrl: z.string().max(1_000).nullable().optional(),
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
  imageUrl: z.string().max(16_000).nullable().optional(),
  imageUrls: z.array(z.string().max(16_000)).max(3).optional(),
  videoUrl: z.string().max(4_000).nullable().optional(),
  videoTranscript: z.string().max(4_000).nullable().optional(),
  videoDurationSec: z.number().min(0).max(36_000).nullable().optional(),
  take: z.string().max(2_000).optional(),
  takeIsInstruction: z.boolean().optional(),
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
  liveWeb: z.boolean().optional().default(false),
  postTimestamp: z.string().max(100).nullable().optional(),
  threadComments: z
    .array(
      z.object({
        handle: z.string().max(100),
        name: z.string().max(500).optional(),
        text: z.string().max(5_000),
      })
    ).max(10)
    .optional()
    .default([]),
  previousDrafts: z.array(z.string().max(4_000)).max(10).optional().default([]),
}).transform(body => body.mode === "auto" ? {
  ...body, tone: "Auto", style: "Auto", length: "Auto", tactic: "auto",
  pitch: "off", spin: "steady", algoMode: false, humanTone: false,
} : body);

generateRoute.post("/api/generate", clerkAuth, zValidator("json", generateSchema), async (c) => {
  const userId = c.get("userId");
  const userPlan = c.get("userPlan") || "free";
  const { body, videoNote } = applyVideoPolicy(c.req.valid("json"), c.env.VIDEO_ANALYSIS_ENABLED);
  if (videoNote && missingMediaCaption(body.post, body.postAuthor, body.authorHandle) &&
      ![body.take, body.videoTranscript, body.imageAlt, body.quoteContext, body.parentContext, body.cardContext, body.cardTitle].some(v => v?.trim()) &&
      !(body.contextAware && body.threadComments?.some(comment => comment.text.trim()))) {
    return c.json({ code: "VIDEO_NEEDS_CONTEXT", error: "Video analysis is off. Add your take so OneReply has something to reply to." }, 422);
  }
  const imageOnly = Boolean(body.hasImage && !body.hasVideo && !body.isGif &&
    missingMediaCaption(body.post, body.postAuthor, body.authorHandle));
  if (imageOnly && !body.imageUrl?.trim() && !body.imageUrls?.some(url => url.trim()) &&
      !body.imageAlt?.trim() && !body.take?.trim()) {
    return c.json({ error: "Image unavailable. Refresh the post and try again." }, 422);
  }
  const db = c.env.DB;
  const requestId = c.req.header("Idempotency-Key") || c.get("requestId") || crypto.randomUUID();
  const traceId = c.get("traceId") || crypto.randomUUID().replace(/-/g, "");

  if (!db && c.env.ENVIRONMENT !== "development" && c.env.ENVIRONMENT !== "test") {
    return c.json({ error: "Service temporarily unavailable", code: "DB_UNAVAILABLE" }, 503);
  }

  let dailyAllowance = userPlan === "pro" ? 500 : 20;
  let currentUsage = 0;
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
    const genQuota = entitlements.limits.generation;
    dailyAllowance = genQuota.effectiveLimit;
    currentUsage = genQuota.used;

    if (genQuota.disabled) {
      return c.json(
        {
          error: "Generation is disabled for this account.",
          currentUsage,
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
      operation: "generation",
      dateUtc,
      policyVersion,
      effectiveLimit: dailyAllowance,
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
          error: "Daily generation allowance reached.",
          currentUsage,
          limit: dailyAllowance,
          plan: effectivePlan,
          resetAt,
        },
        429
      );
    }
  }

  // 2. Fetch user's stored voice profile and custom guidance if useMyVoice is enabled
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
    [body.post, body.take, body.quoteContext, body.parentContext].filter(Boolean).join("\n"),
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
      if (db) await releaseQuotaFailure(db, requestId, userId, "generation", dateUtc, "context_error");
      throw error;
    });
  const userProfile = voice?.profile_markdown || "";
  const userGuidance = voice?.custom_guidance || "";
  if (c.req.raw.signal.aborted) {
    if (db) await releaseQuotaFailure(db, requestId, userId, "generation", dateUtc, "client_cancelled");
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
    hasContext: Boolean(body.post || body.take || body.quoteContext || body.parentContext),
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
  const promptVersion = body.mode === "auto" ? "generate-auto-v1" : "generate-v9";

  const takeText = body.take?.trim() || "";
  const effectiveAllowEmoji = takeText
    ? (/\b(?:no|without|zero|remove|drop|strip)\s+(?:any\s+)?emojis?\b/i.test(takeText)
        ? false
        : /\b(?:add|use|include|with|put)\b[^.!?\n]*\bemojis?\b|\p{Extended_Pictographic}/iu.test(takeText)
          ? true
          : body.allowEmoji)
    : body.allowEmoji;

  const { prompt, maxLen, isPostQuestion, allowQuestion } = assembleReplyPrompt({
    auto: body.mode === "auto",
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
    videoDurationSec: effectiveVideoDurationSec,
    videoTranscript: body.videoTranscript,
    imageCount: body.imageUrls?.length || (body.imageUrl ? 1 : 0),
    imageAlt: body.imageAlt,
    take: body.take,
    takeIsInstruction: body.takeIsInstruction,
    userProfile,
    userGuidance,
    tone: body.tone,
    style: body.style,
    length: body.length,
    allowEmoji: effectiveAllowEmoji,
    useMyVoice: body.useMyVoice,
    tactic: body.tactic,
    pitch: body.pitch,
    spin: body.spin,
    algoMode: body.algoMode,
    humanTone: body.humanTone,
    contextAware: body.contextAware,
    threadComments: body.threadComments,
    previousDrafts: body.previousDrafts,
    replyMemory: memory.block,
    postTimestamp: body.postTimestamp,
    webContext: webSearch?.contextBlock || "",
  });

  // 4. Execute generation with failover and deterministic linting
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
      imageOnly,
      hasImage: body.hasImage,
      lacksTextContext: missingMediaCaption(body.post, body.postAuthor, body.authorHandle) &&
        ![body.imageAlt, body.videoTranscript, body.take, body.quoteContext, body.parentContext, body.cardContext,
          body.cardTitle, webSearch?.contextBlock].some(value => value?.trim()) &&
        !(body.contextAware && body.threadComments?.length),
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
      tone: body.tone,
      maxLen,
      userTake: body.take,
      takeIsInstruction: body.takeIsInstruction,
      allowEmoji: effectiveAllowEmoji,
      isPostQuestion,
      allowQuestion,
      regenerate: Boolean(body.previousDrafts?.length),
      previousDrafts: body.previousDrafts,
    });
  } catch (err) {
    const failedAttempts = err instanceof AiProviderError ? err.attempts : [];
    if (db) {
      await releaseQuotaFailure(db, requestId, userId, "generation", dateUtc, "provider_error");
      await logAiAttempts(c.get("executionCtx"), db, requestId, promptVersion, failedAttempts);
    }
    emitLangfuseMetadata(c.env, c.get("executionCtx")?.waitUntil.bind(c.get("executionCtx")), {
      traceId,
      requestId,
      operation: "generation",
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
      tags: [mediaTag, ...(liveWebUsed ? ["live-web"] : []), "failed", ...(failedAttempts.length > 1 ? ["fallback"] : [])],
      fallbackUsed: failedAttempts.length > 1,
      errorMessage: err instanceof Error ? err.message : "Provider error",
      attempts: failedAttempts,
      steps: telemetrySteps.length ? telemetrySteps : undefined,
      metadata: {
        tone: body.tone,
        style: body.style,
        length: body.length,
        tactic: body.tactic,
        useMyVoice: body.useMyVoice,
        hasVideo: Boolean(body.hasVideo),
        isGif: Boolean(body.isGif),
        hasImage: Boolean(body.hasImage),
        videoResolved: Boolean(effectiveVideoUrl),
        videoDurationSec: effectiveVideoDurationSec ?? undefined,
        liveWebRequested: Boolean(body.liveWeb),
        liveWebUsed,
      },
      input: {
        post: body.post,
        authorHandle: body.authorHandle,
        take: body.take,
        tone: body.tone,
        style: body.style,
        length: body.length,
        tactic: body.tactic,
        imageUrl: body.imageUrl,
        imageUrls: body.imageUrls,
        videoUrl: effectiveVideoUrl,
      },
    });
    if ((imageOnly || body.hasVideo || body.isGif) && err instanceof AiProviderError && err.message === "The draft came back empty.") {
      return c.json({ error: "Couldn’t draft from this media. Add your angle or retry." }, 422);
    }
    throw err;
  }

  // The reader left this post before the draft arrived. Do not charge them.
  if (c.req.raw.signal.aborted) {
    if (db) await releaseQuotaFailure(db, requestId, userId, "generation", dateUtc, "client_cancelled");
    return c.body(null, 204);
  }

  // 5. Settle successful reservation in D1
  let nextUsageCount = currentUsage + 1;
  if (db) {
    await settleQuotaSuccess(db, requestId, userId, "generation", dateUtc, traceId, "generate", memory.exposure);
    await logAiAttempts(c.get("executionCtx"), db, requestId, promptVersion, result.attempts);
    const updatedRow: any = await db
      .prepare(`SELECT generation_count FROM daily_usage WHERE user_id = ? AND date_utc = ?`)
      .bind(userId, dateUtc)
      .first();
    if (typeof updatedRow?.generation_count === "number") {
      nextUsageCount = updatedRow.generation_count;
    }
  }

  emitLangfuseMetadata(c.env, c.get("executionCtx")?.waitUntil.bind(c.get("executionCtx")), {
    traceId,
    requestId,
    operation: "generation",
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
    tags: [mediaTag, ...(liveWebUsed ? ["live-web"] : []), result.provider, ...(result.fallbackUsed ? ["fallback"] : [])],
    fallbackUsed: result.fallbackUsed ?? false,
    inputTokens: result.usage?.prompt_tokens,
    outputTokens: result.usage?.completion_tokens,
    totalTokens: result.usage?.total_tokens,
    attempts: result.attempts,
    steps: telemetrySteps.length ? telemetrySteps : undefined,
    metadata: {
      tone: body.tone,
      style: body.style,
      length: body.length,
      tactic: body.tactic,
      useMyVoice: body.useMyVoice,
      freshness: body.previousDrafts?.length ? result.freshness : undefined,
      qualityFlags: result.qualityFlags?.join(","),
      hasVideo: Boolean(body.hasVideo),
      isGif: Boolean(body.isGif),
      hasImage: Boolean(body.hasImage),
      videoResolved: Boolean(effectiveVideoUrl),
      videoDurationSec: effectiveVideoDurationSec ?? undefined,
      liveWebRequested: Boolean(body.liveWeb),
      liveWebUsed,
    },
    input: {
      post: body.post,
      authorHandle: body.authorHandle,
      take: body.take,
      tone: body.tone,
      style: body.style,
      length: body.length,
      tactic: body.tactic,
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
      takeaway: result.takeaway,
      reasoning: result.reasoning || undefined,
      freshness: result.freshness,
    },
  });

  return c.json({
    success: true,
    outputId: db ? requestId : undefined,
    text: result.text,
    takeaway: result.takeaway,
    intent: result.intent,
    mood: result.mood,
    fit: result.fit,
    vibe: result.vibe,
    freshness: result.freshness,
    provider: result.provider,
    model: result.model,
    fallbackUsed: result.fallbackUsed,
    usage: {
      plan: effectivePlan,
      limit: dailyAllowance,
      generationCount: nextUsageCount,
      remaining: Math.max(0, dailyAllowance - nextUsageCount),
      resetAt,
    },
  });
});
