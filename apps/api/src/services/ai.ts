import { callGemini, geminiModel } from "../providers/gemini";
import { cleanDraft, cleanProse, editProblem, repairEdit, type DraftEdit } from "./draft-edit";
import { Bindings } from "../types";
import { groqPool, GroqCallOptions } from "../providers/groq";
import { callNvidia, NvidiaCallOptions } from "../providers/nvidia";
import {
  buildAssistantMessageOutput,
  buildOpenAiChatMessagesInput,
  logStructured,
  type TelemetryAttempt,
} from "./observability";

export interface UnifiedGenerationResult {
  text: string;
  takeaway: string;
  intent: string;
  mood: string;
  fit: string;
  vibe: string;
  freshness: number;
  qualityFlags?: string[];
  reasoning: string;
  provider: "groq" | "nvidia" | "gemini";
  model: string;
  fallbackUsed?: boolean;
  usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
  attempts: TelemetryAttempt[];
}

export class AiProviderError extends Error {
  constructor(
    message: string,
    public readonly provider: "groq" | "nvidia" | "gemini",
    public readonly model: string,
    options?: ErrorOptions & { attempts?: TelemetryAttempt[] }
  ) {
    super(message, options);
    this.name = "AiProviderError";
    this.attempts = options?.attempts || [];
  }
  public readonly attempts: TelemetryAttempt[];
}

export async function executeGeneration(
  env: Bindings,
  options: {
    prompt: string;
    imageOnly?: boolean;
    hasImage?: boolean;
    lacksTextContext?: boolean;
    post?: string;
    threadComments?: Array<{ handle: string; text: string }>;
    sourceContext?: string;
    signal?: AbortSignal;
    regenerate?: boolean;
    imageUrl?: string | null;
    imageUrls?: string[];
    videoUrl?: string | null;
    hasVideo?: boolean;
    isGif?: boolean;
    liveWebUsed?: boolean;
    tone?: string;
    maxLen: number;
    userTake?: string;
    takeIsInstruction?: boolean;
    allowEmoji?: boolean;
    isPostQuestion?: boolean;
    allowQuestion?: boolean;
    previousDrafts?: string[];
    preserveDraft?: boolean;
    edit?: DraftEdit;
    groqModel?: string;
    maxTokens?: number;
    temperature?: number;
    reasoningEffort?: "none" | "low" | "medium" | "high";
  }
): Promise<UnifiedGenerationResult> {
  // Initialize Groq pool if needed
  groqPool.initialize(env.GROQ_API_KEYS, env.GROQ_API_KEY);

  let rawOutput = "";
  let reasoning = "";
  let providerUsed: "groq" | "nvidia" | "gemini" = "groq";
  let fallbackUsed = false;
  let usage: UnifiedGenerationResult["usage"];

  const groqModel = options.groqModel || env.GROQ_MODEL || "qwen/qwen3.8-27b";
  const enhanceFallback = options.preserveDraft && groqModel === "openai/gpt-oss-20b";
  const textFallbackModel = enhanceFallback ? "qwen/qwen3.8-27b" : "openai/gpt-oss-120b";
  const defaultNvidiaModel = env.NVIDIA_MODEL || "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning";
  const nvidiaModel = options.liveWebUsed && env.NVIDIA_WEB_MODEL
    ? env.NVIDIA_WEB_MODEL
    : defaultNvidiaModel;
  let modelUsed = groqModel;

  const safeVideoUrl =
    options.videoUrl && /^(https:\/\/|data:video\/)/i.test(options.videoUrl)
      ? options.videoUrl
      : null;
  const hasAnyImage = Boolean(
    options.imageUrl || (Array.isArray(options.imageUrls) && options.imageUrls.length > 0)
  );
  const isVideoPost = Boolean(options.hasVideo || options.isGif || safeVideoUrl);
  const isRichMediaOrHumor = Boolean(
    isVideoPost ||
      options.liveWebUsed ||
      hasAnyImage ||
      /witty|humor|bold/i.test(options.tone || "")
  );

  const buildGroqParams = () => {
    const resolvedEffort = options.reasoningEffort
      ?? (options.preserveDraft
        ? (groqModel.startsWith("qwen/qwen3") ? "none" : undefined)
        : "low");
    const resolvedMaxTokens = options.maxTokens
      ?? (options.preserveDraft ? 500 : (isRichMediaOrHumor ? 1000 : 800));
    return { resolvedEffort, resolvedMaxTokens };
  };

  const geminiEnabled = Boolean(env.GEMINI_API_KEY && !options.preserveDraft);
  const mediaPost = Boolean(isVideoPost || hasAnyImage || options.hasImage);
  let textOnly = false;
  let repairHint = "";
  function providerPrompt(videoAvailable: boolean) {
    if (textOnly) return options.prompt +
      "\nMedia unavailable. Ignore viewing instructions. Use only written context, captions, alt text and transcripts. Never claim to see or hear the media." + repairHint;
    return options.prompt + (isVideoPost && !videoAvailable
      ? "\nNo video is available to you. Ignore viewing instructions. Use only supplied text and still images. Never claim to have seen or heard the clip."
      : "") + repairHint;
  }

  const callGroqPrimary = async () => {
    const repair = Boolean(options.edit && repairHint);
    const signal = repair ? AbortSignal.timeout(1800) : AbortSignal.timeout(options.edit ? 5000 : 15000);
    const { resolvedEffort, resolvedMaxTokens } = buildGroqParams();
    return groqPool.call(
      {
        signal: options.signal ? AbortSignal.any([options.signal, signal]) : signal,
        maxAttempts: repair ? 1 : undefined,
        prompt: providerPrompt(false),
        imageUrl: textOnly ? null : options.imageUrl,
        imageUrls: textOnly ? [] : options.imageUrls,
        maxTokens: resolvedMaxTokens,
        temperature: options.temperature,
        reasoningEffort: resolvedEffort,
        reasoningFormat: options.preserveDraft ? "hidden" : "parsed",
      },
      groqModel
    );
  };

  const buildNvidiaParams = () => ({
    maxTokens: options.preserveDraft ? 512 : 2048,
    reasoningBudget: options.preserveDraft ? 0 : 512,
  });

  const callNvidiaCandidate = async (retries = options.edit ? 0 : 1, timeoutMs = options.edit ? 6000 : 20000) => {
    const { maxTokens, reasoningBudget } = buildNvidiaParams();
    return callNvidia(
      env.NVIDIA_API_KEY!,
      {
        prompt: providerPrompt(Boolean(safeVideoUrl)),
        imageUrl: textOnly ? null : options.imageUrl,
        imageUrls: textOnly ? [] : options.imageUrls,
        videoUrl: safeVideoUrl,
        maxTokens,
        reasoningBudget,
        timeoutMs,
        signal: options.signal,
        temperature: options.temperature,
        retries,
      },
      nvidiaModel
    );
  };

  const attempts: TelemetryAttempt[] = [];
  const createObsId = () => crypto.randomUUID().replace(/-/g, "").slice(0, 16);

  const runRecordedAttempt = async <T extends { text: string; reasoning: string; usage?: any; model: string }>(
    provider: "groq" | "nvidia" | "gemini",
    defaultModel: string,
    fn: () => Promise<T>
  ): Promise<T> => {
    const startedAtMs = Date.now();
    const attemptOrder = attempts.length + 1;
    const observationId = createObsId();
    const groqParams = buildGroqParams();
    const nvidiaParams = buildNvidiaParams();
    const modelParameters = provider === "gemini" ? { maxOutputTokens: 2048 } : provider === "groq"
      ? {
          temperature: options.temperature ?? 0.7,
          top_p: 0.95,
          max_tokens: groqParams.resolvedMaxTokens,
          ...(defaultModel === textFallbackModel && defaultModel !== groqModel
            ? { reasoning_effort: "low" }
            : groqParams.resolvedEffort ? { reasoning_effort: groqParams.resolvedEffort } : {}),
        }
      : {
          temperature: options.temperature ?? 0.7,
          top_p: 0.95,
          max_tokens: nvidiaParams.maxTokens,
          reasoning_budget: nvidiaParams.reasoningBudget,
        };
    const attemptInput = buildOpenAiChatMessagesInput({
      prompt: providerPrompt(provider !== "groq" && Boolean(safeVideoUrl)),
      imageUrl: textOnly ? null : options.imageUrl,
      imageUrls: textOnly ? [] : options.imageUrls,
      videoUrl: provider !== "groq" ? safeVideoUrl : null,
    });

    try {
      const res = await fn();
      const endedAtMs = Date.now();
      attempts.push({
        observationId,
        attemptOrder,
        provider,
        model: res.model || defaultModel,
        outcome: "succeeded",
        latencyMs: Math.max(0, endedAtMs - startedAtMs),
        startedAtMs,
        endedAtMs,
        inputTokens: res.usage?.prompt_tokens ?? null,
        outputTokens: res.usage?.completion_tokens ?? null,
        totalTokens: res.usage?.total_tokens ?? null,
        reasoningTokens: res.usage?.completion_tokens_details?.reasoning_tokens ?? null,
        modelParameters,
        input: attemptInput,
        output: buildAssistantMessageOutput(res.text, res.reasoning),
      });
      return res;
    } catch (err: any) {
      const endedAtMs = Date.now();
      const isTimeout = err?.name === "TimeoutError" || err?.name === "AbortError";
      const statusCode = typeof err?.status === "number" ? err.status : undefined;
      const errorMessage = err instanceof Error ? err.message : String(err);
      logStructured("warn", "ai_attempt_failed", {
        provider,
        model: defaultModel,
        attemptOrder,
        outcome: isTimeout ? "timeout" : "failed",
        statusCode: statusCode ?? null,
        latencyMs: Math.max(0, endedAtMs - startedAtMs),
        errorName: err?.name || "Error",
        errorMessage: env.ENVIRONMENT !== "production" ? errorMessage.slice(0, 240) : undefined,
      });
      attempts.push({
        observationId,
        attemptOrder,
        provider,
        model: defaultModel,
        outcome: isTimeout ? "timeout" : "failed",
        latencyMs: Math.max(0, endedAtMs - startedAtMs),
        startedAtMs,
        endedAtMs,
        statusCode,
        errorMessage,
        modelParameters,
        input: attemptInput,
      });
      throw err;
    }
  };

  const runGroq = async () => {
    return runRecordedAttempt("groq", groqModel, callGroqPrimary).catch(async error => {
      // Keep media on vision-capable models. A Qwen rate limit can be model-specific.
      const status = error?.status;
      if ((!enhanceFallback && !groqModel.startsWith("qwen/")) || (!textOnly && (hasAnyImage || isVideoPost)) ||
          options.signal?.aborted || error?.name === "AbortError" ||
          (status && status !== 413 && status !== 408 && status !== 429 && status < 500)) throw error;
      fallbackUsed = true;
      return runRecordedAttempt("groq", textFallbackModel, () => groqPool.call({
        signal: options.signal ? AbortSignal.any([options.signal, AbortSignal.timeout(8000)]) : AbortSignal.timeout(8000),
        prompt: providerPrompt(false),
        maxTokens: buildGroqParams().resolvedMaxTokens,
        temperature: options.temperature,
        reasoningEffort: "low",
      }, textFallbackModel));
    });
  };

  const runGemini = async (maxRetries = 2) => {
    const images = [...new Set([options.imageUrl, ...(options.imageUrls ?? [])].filter((url): url is string => !!url))].slice(0, 4);
    const deadline = AbortSignal.timeout(14000);
    for (let i = 0; ; i++) {
      const signals = [deadline, AbortSignal.timeout(8000)];
      if (options.signal) signals.push(options.signal);
      try {
        return await runRecordedAttempt("gemini", geminiModel, () =>
          callGemini(env.GEMINI_API_KEY!, providerPrompt(Boolean(safeVideoUrl)), images, safeVideoUrl, AbortSignal.any(signals)));
      } catch (error: any) {
        const transient = error instanceof TypeError || error.name === "TimeoutError" ||
          [408, 429, 500, 502, 503, 504].includes(error.status);
        const delay = error.retryAfter ? Number(error.retryAfter) * 1000 : 200 * 2 ** i;
        if (!transient || i >= maxRetries || deadline.aborted || options.signal?.aborted ||
            !Number.isFinite(delay) || delay > 1500) throw error;
        await new Promise(resolve => setTimeout(resolve, delay));
        if (deadline.aborted || options.signal?.aborted) throw error;
      }
    }
  };

  // Character budget is a routing heuristic, not a model token count.
  // Keep text-only prompts on Groq's rotating key pool up to ~6k tokens (24k chars);
  // Groq 413/429 still falls back cleanly to openai/gpt-oss-120b -> Gemini.
  const groqPromptCharLimit = Number(env.GROQ_PROMPT_CHAR_LIMIT) || 24000;
  const preferGemini = mediaPost || options.prompt.length > groqPromptCharLimit;
  const preferNvidia = !options.preserveDraft && (isVideoPost ||
    (options.liveWebUsed && options.prompt.length > (hasAnyImage ? 5500 : 8500)));
  const missingMedia = geminiEnabled && mediaPost && !safeVideoUrl && !hasAnyImage;
  const routes: UnifiedGenerationResult["provider"][] = [];
  if (groqPool.hasKeys()) routes.push("groq");
  if (missingMedia) {
    fallbackUsed = true;
    if (!routes.length) routes.push("gemini");
  } else if (geminiEnabled || env.NVIDIA_API_KEY) {
    const provider = geminiEnabled ? "gemini" : "nvidia";
    if (geminiEnabled ? preferGemini : preferNvidia) routes.unshift(provider);
    else routes.push(provider);
  }
  if (!routes.length) throw new AiProviderError("No AI providers configured on backend.", "groq", groqModel, { attempts });

  for (const provider of routes) {
    textOnly = missingMedia || (geminiEnabled && mediaPost && provider === "groq");
    if (textOnly && options.lacksTextContext) {
      throw new AiProviderError("The draft came back empty.", "gemini", geminiModel, { attempts });
    }
    try {
      const result = provider === "gemini" ? await runGemini()
        : provider === "groq" ? await runGroq()
        : await runRecordedAttempt("nvidia", nvidiaModel, () =>
          preferNvidia && groqPool.hasKeys() ? callNvidiaCandidate(0, 8000) : callNvidiaCandidate());
      rawOutput = result.text;
      reasoning = result.reasoning;
      providerUsed = provider;
      modelUsed = result.model;
      usage = result.usage;
      break;
    } catch (cause) {
      if (options.signal?.aborted || provider === routes.at(-1)) {
        throw new AiProviderError("All configured AI providers failed.", provider,
          attempts.at(-1)?.model ?? groqModel, { cause, attempts });
      }
      fallbackUsed = true;
    }
  }

  // Editing a user's draft must not run the generation linter, which can remove
  // punctuation, questions, or paragraphs the author intentionally included.
  if (options.preserveDraft) {
    let text = cleanDraft(stripThinkTags(rawOutput), options.edit);
    if (!text) {
      if (attempts.length > 0) {
        attempts[attempts.length - 1].outcome = "failed";
        attempts[attempts.length - 1].errorMessage = "Empty provider result";
      }
      throw new AiProviderError("The provider returned an empty result.", providerUsed, modelUsed, { attempts });
    }
    if (options.edit) {
      const problem = editProblem(options.edit, text);
      const hint = problem && repairEdit(options.edit, problem);
      if (hint && attempts.length === 1 && providerUsed === "groq" && !options.signal?.aborted && attempts[0].latencyMs < 2500) {
        repairHint = "\n" + hint;
        try {
          const retry = await runRecordedAttempt("groq", groqModel, callGroqPrimary);
          text = cleanDraft(stripThinkTags(retry.text), options.edit);
          usage = retry.usage;
          modelUsed = retry.model;
        } catch {
          // The route validates the remaining candidate before charging.
        }
      }
    }
    if (
      options.regenerate &&
      options.previousDrafts?.length &&
      calculateNovelty(text, options.previousDrafts) === 0 &&
      attempts.length === 1 &&
      providerUsed === "groq" &&
      !options.signal?.aborted
    ) {
      repairHint = "\nYour previous output repeated an earlier draft verbatim. Write a noticeably fresh wording while keeping the user's meaning.";
      try {
        const retry = await runRecordedAttempt("groq", groqModel, callGroqPrimary);
        const candidate = cleanDraft(stripThinkTags(retry.text), options.edit);
        if (candidate && calculateNovelty(candidate, options.previousDrafts) > 0) {
          text = candidate;
          usage = retry.usage;
          modelUsed = retry.model;
        }
      } catch {
        // Keep the existing candidate if the diversity retry fails.
      }
    }
    text = text.replace(/(?<!\p{Emoji_Modifier_Base})\p{Emoji_Modifier}/gu, "").replace(/[ \t]+$/gm, "").trim();
    return { text, takeaway: "", intent: "", mood: "", fit: "", vibe: "", freshness: calculateNovelty(text, options.previousDrafts || []), reasoning: "", provider: providerUsed, model: modelUsed, fallbackUsed, usage, attempts };
  }

  if (!reasoning) {
    const thinkMatch = rawOutput.match(/<think>([\s\S]*?)<\/think>/i);
    if (thinkMatch?.[1]) reasoning = thinkMatch[1].trim();
  }

  let shaped = shapeReply(rawOutput, options);
  const repairableFlags = new Set([
    "duplicate",
    "possible_counter_question",
    "unsolicited_exclusivity",
    "dropped_take",
    "unverified_comment_claim",
    "language_mismatch",
  ]);
  const activeRepairFlags = shaped.qualityFlags.filter((flag) => repairableFlags.has(flag));
  if (!(geminiEnabled && mediaPost) && shaped.text && activeRepairFlags.length > 0 && attempts.length === 1 && env.REPLY_REPAIR_ENABLED === "true" &&
      !options.signal?.aborted && (providerUsed === "groq" ? geminiEnabled || env.NVIDIA_API_KEY : groqPool.hasKeys())) {
    const original = shaped;
    repairHint = buildTargetedRepairHint(activeRepairFlags, original.text, options.userTake);
    try {
      const backup = providerUsed === "groq"
        ? geminiEnabled ? await runGemini(0) : await runRecordedAttempt("nvidia", nvidiaModel, () => callNvidiaCandidate(0))
        : await runRecordedAttempt("groq", groqModel, callGroqPrimary);
      const candidate = shapeReply(backup.text, options);
      const candidateRepairFlags = candidate.qualityFlags.filter((flag) => repairableFlags.has(flag));
      const improved = Boolean(
        candidate.text &&
        !candidate.qualityFlags.includes("duplicate") &&
        (candidateRepairFlags.length < activeRepairFlags.length ||
          (activeRepairFlags.includes("duplicate") && calculateNovelty(candidate.text, options.previousDrafts) > 0)),
      );
      if (improved) {
        shaped = candidate;
        providerUsed = backup.provider;
        modelUsed = backup.model;
        usage = backup.usage;
        reasoning = backup.reasoning;
        fallbackUsed = true;
      }
    } catch {
      // A usable first draft survives an optional quality/diversity retry.
    }
  }
  // A rate-limited or malformed first pass should not become a blank draft.
  // Try the backup model once before charging the user for nothing.
  if (!shaped.text) {
    if (shaped.qualityFlags.includes("copied_reply")) {
      repairHint = "\nWrite a different comeback to the original post. Do not reuse a nearby reply, even with a different emoji. Put plain words inside any formatter.";
    } else if (options.imageOnly) {
      repairHint = "\nUse the attachment itself. If you cannot identify the subject, leave REPLY empty.";
    }
    if (attempts.length > 0) {
      attempts[attempts.length - 1].outcome = "failed";
      attempts[attempts.length - 1].errorMessage = "Empty shaped output";
    }
    if (attempts.every(attempt => attempt.provider === "groq") &&
        !options.signal?.aborted && providerUsed === "groq" && (geminiEnabled || env.NVIDIA_API_KEY)) {
      try {
        const backup = geminiEnabled ? await runGemini() : await runRecordedAttempt("nvidia", nvidiaModel, () => callNvidiaCandidate());
        rawOutput = backup.text;
        reasoning = backup.reasoning || reasoning;
        providerUsed = backup.provider;
        modelUsed = backup.model;
        fallbackUsed = true;
        usage = backup.usage;
        shaped = shapeReply(rawOutput, options);
      } catch (err) {
        throw new AiProviderError("The draft came back empty and fallback failed.", geminiEnabled ? "gemini" : "nvidia", geminiEnabled ? geminiModel : nvidiaModel, { cause: err, attempts });
      }
    } else if (!options.signal?.aborted && groqPool.hasKeys() &&
        ((providerUsed === "nvidia" && attempts.length === 1) ||
         (providerUsed === "gemini" && routes[0] === "gemini" && !options.lacksTextContext))) {
      textOnly = providerUsed === "gemini" && mediaPost;
      try {
        const groqRes = await runRecordedAttempt("groq", groqModel, callGroqPrimary);
        rawOutput = groqRes.text;
        reasoning = groqRes.reasoning || reasoning;
        providerUsed = "groq";
        modelUsed = groqRes.model;
        fallbackUsed = true;
        usage = groqRes.usage;
        shaped = shapeReply(rawOutput, options);
      } catch (err) {
        throw new AiProviderError("The draft came back empty and fallback failed.", "groq", groqModel, { cause: err, attempts });
      }
    }
  }
  if (!shaped.text) {
    if (attempts.length > 0) {
      attempts[attempts.length - 1].outcome = "failed";
      attempts[attempts.length - 1].errorMessage = "Empty shaped output";
    }
    throw new AiProviderError("The draft came back empty.", providerUsed, modelUsed, { attempts });
  }

  return {
    ...shaped,
    freshness: calculateNovelty(shaped.text, options.previousDrafts || []),
    reasoning,
    provider: providerUsed,
    model: modelUsed,
    fallbackUsed,
    usage,
    attempts,
  };
}

function stripThinkTags(raw: string): string {
  return String(raw || "")
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/<think>[\s\S]*$/gi, "")
    .trim();
}

const TAKE_STOPWORDS = new Set([
  "this", "that", "with", "from", "have", "will", "would", "could", "should",
  "they", "them", "their", "your", "about", "what", "when", "where", "which",
  "there", "here", "just", "very", "really", "some", "more", "less", "good",
  "nice", "actually", "also", "only", "make", "made", "been", "being", "into",
]);

function buildTargetedRepairHint(flags: string[], previousText: string, userTake?: string): string {
  const hints: string[] = [];
  if (flags.includes("duplicate")) {
    hints.push("The last draft repeated a previous reply. Keep the same point but change the wording. Avoid this exact text: " + JSON.stringify(previousText));
  }
  if (flags.includes("possible_counter_question")) {
    hints.push("Do not ask a question back to the author. Answer directly with zero question marks.");
  }
  if (flags.includes("dropped_take") && userTake?.trim()) {
    hints.push("The last draft dropped USER INPUT. Express this exact point directly without replacing it: " + JSON.stringify(userTake.trim()));
  }
  if (flags.includes("unsolicited_exclusivity")) {
    hints.push("Do not add exclusivity words like 'only', 'exclusively', or 'my whole setup'.");
  }
  if (flags.includes("unverified_comment_claim")) {
    hints.push("Do not state unverified prices, numbers, or claims from nearby comments as fact.");
  }
  if (flags.includes("language_mismatch")) {
    hints.push("Match the selected post's language and script exactly.");
  }
  return hints.length ? "\n" + hints.join(" ") : "";
}

function hasScriptMismatch(postText: string, replyText: string, userTake = ""): boolean {
  if (!postText || /\benglish\b/i.test(userTake)) return false;
  const scripts: Array<[RegExp, number]> = [
    [/[\u0900-\u097F]/g, 3],
    [/[\u0600-\u06FF]/g, 3],
    [/[\u0400-\u04FF]/g, 3],
    [/[\u4E00-\u9FFF]/g, 2],
  ];
  for (const [pattern, minCount] of scripts) {
    const postMatches = postText.match(pattern);
    if (postMatches && postMatches.length >= minCount) {
      return !new RegExp(pattern.source).test(replyText);
    }
  }
  return false;
}

export function replyQualityFlags(text: string, options: {
  maxLen: number;
  post?: string;
  userTake?: string;
  takeIsInstruction?: boolean;
  threadComments?: Array<{ handle: string; text: string }>;
  sourceContext?: string;
  previousDrafts?: string[];
  regenerate?: boolean;
  isPostQuestion?: boolean;
  allowQuestion?: boolean;
}) {
  const flags: string[] = [];
  if (!text.trim()) return ["blank"];
  if (/^\s*(VIBE|MOOD|FIT|INTENT|TAKEAWAY|REPLY):/im.test(text)) flags.push("metadata");
  if (text.length > options.maxLen) flags.push("over_limit");

  const withoutUrls = text.replace(/https?:\/\/\S+/gi, "");
  const strippedTrailing = withoutUrls.replace(/[\s"'”’)\]\p{Extended_Pictographic}\uFE0F\u200D\u{1F3FB}-\u{1F3FF}]+$/gu, "");
  if (options.isPostQuestion && !options.allowQuestion && (/[?؟]$/.test(strippedTrailing) || /[?؟]/.test(withoutUrls))) {
    flags.push("possible_counter_question");
  }

  const normalize = (s: string) => s.normalize("NFC").trim().toLowerCase().replace(/\s+/gu, " ");
  if (options.regenerate && options.previousDrafts?.some(s => normalize(s) === normalize(text))) {
    flags.push("duplicate");
  }

  const take = String(options.userTake || "").trim();
  if (take) {
    if (!/\b(only|just|solely|exclusively|nothing else|that'?s all|that'?s about it|whole setup)\b/i.test(take)) {
      if (/(?<!\bnot\s)(?<!\bif\s)\bonly\b(?!\s+(?:if|when|way|thing|time|difference|reason|part|problem|issue|works|helps|takes))|\b(?:exclusively|solely|my whole setup|that['’]?s about it)\b/i.test(text)) {
        flags.push("unsolicited_exclusivity");
      }
    }

    const isMetaInstruction = options.takeIsInstruction || /^(?:(?:one|two|three|a|\d+)\s+line|keep|make|fix|write|add|remove|don'?t|change|use)\b/i.test(take);
    const takeHasNonAscii = /[^\x00-\x7F]/.test(take);
    const postHasNonAscii = /[^\x00-\x7F]/.test(options.post || "");
    const crossScriptTranslation = Boolean(options.post && takeHasNonAscii !== postHasNonAscii);
    if (!isMetaInstruction && !crossScriptTranslation) {
      const normalizedReply = normalize(text);
      const literalTokens = [
        ...(take.match(/--[a-z0-9-]+/gi) || []),
        ...(take.match(/\b\d+(?:[–-]\d+)?\b/g) || []),
      ].map((t) => t.toLowerCase());
      const wordTokens = (normalize(take).match(/[\p{L}\p{M}\p{N}]{3,}/gu) || [])
        .filter((w) => /[^\x00-\x7F]/.test(w) || (w.length >= 4 && !TAKE_STOPWORDS.has(w)));
      const distinctive = [...new Set([...literalTokens, ...wordTokens])].slice(0, 6);
      if (distinctive.length > 0) {
        const matched = distinctive.some((token) => {
          if (normalizedReply.includes(token)) return true;
          if (/^[a-z]{5,}$/.test(token)) {
            return normalizedReply.includes(token.slice(0, 4));
          }
          return false;
        });
        if (!matched) flags.push("dropped_take");
      }
    }
  }

  if (options.threadComments?.length) {
    const pricePattern = /[$€£₹]\s?\d+(?:[.,]\d+)?(?:\s?[kKmMbB])?|\b\d+(?:[.,]\d+)?\s?(?:dollars?|usd|eur|euros?|inr|rs)\b/gi;
    const commentText = options.threadComments.map((c) => c.text).join("\n");
    const commentClaims = (commentText.match(pricePattern) || []).map((v) => v.toLowerCase().replace(/\s+/g, ""));
    const verifiedSource = `${options.sourceContext || options.post || ""}\n${take}`.toLowerCase().replace(/\s+/g, "");
    const normalizedReplyCompact = text.toLowerCase().replace(/\s+/g, "");
    const leaked = commentClaims.some((claim) => !verifiedSource.includes(claim) && normalizedReplyCompact.includes(claim));
    if (leaked) flags.push("unverified_comment_claim");
  }

  if (options.post && hasScriptMismatch(options.post, text, take)) {
    flags.push("language_mismatch");
  }

  return flags;
}

// Only the model can opt into a formatter. Never infer one from the source post.
function renderReplyFormat(reply: string, maxLen: number, allowEmoji = true): string {
  const match = reply.match(/^\[\[(binary|hex):([^\]\n]*)\]\](.*)$/i);
  if (!match) return reply;
  const [, format, content, tail] = match;
  const words = content.trim();
  if (!words) return "";
  const emoji = tail.trim();
  if (emoji && !/^(?:\p{Extended_Pictographic}[\uFE0F\p{Emoji_Modifier}]*\u200D?)+$/u.test(emoji)) {
    return words + tail;
  }
  const binary = format.toLowerCase() === "binary";
  const suffix = allowEmoji && emoji ? " " + emoji : "";
  // Some providers put already formatted bytes inside the wrapper.
  const formatted = binary ? /^(?:[01]{8}\s+)*[01]{8}$/ : /^(?:[\da-f]{2}\s+)+[\da-f]{2}$/i;
  if (formatted.test(words)) return words.length + suffix.length <= maxLen ? words + suffix : "";
  const bytes = new TextEncoder().encode(words);
  const width = binary ? 8 : 2;
  // Keep the complete thought in plain text if encoding would cut it short.
  if (bytes.length * (width + 1) - 1 + suffix.length > maxLen) return words + suffix;
  return Array.from(bytes, byte => byte.toString(binary ? 2 : 16).padStart(width, "0")).join(" ") + suffix;
}

function shapeReply(
  rawOutput: string,
  options: {
    maxLen: number;
    imageOnly?: boolean;
    hasImage?: boolean;
    lacksTextContext?: boolean;
    post?: string;
    threadComments?: Array<{ handle: string; text: string }>;
    sourceContext?: string;
    userTake?: string;
    takeIsInstruction?: boolean;
    allowEmoji?: boolean;
    isPostQuestion?: boolean;
    allowQuestion?: boolean;
    previousDrafts?: string[];
    regenerate?: boolean;
  }
) {
  let textToParse = stripThinkTags(rawOutput);
  const startIdx = textToParse.search(/^(VIBE|MOOD|FIT|TAKEAWAY|INTENT|REPLY):/im);
  if (startIdx !== -1) {
    textToParse = textToParse.slice(startIdx);
  }

  const hasHeaderTags = /^(?:VIBE|MOOD|FIT|TAKEAWAY|INTENT|REPLY):/im.test(textToParse);
  const vibeMatch = textToParse.match(/VIBE:\s*([^\n]+)/i);
  const moodMatch = textToParse.match(/MOOD:\s*([^\n]+)/i);
  const fitMatch = textToParse.match(/FIT:\s*([^\n]+)/i);
  const takeawayMatch = textToParse.match(/TAKEAWAY:\s*([^\n]+)/i);
  const intentMatch = textToParse.match(/INTENT:\s*([^\n]+)/i);
  const replyMatch = textToParse.match(/(?:^|\n)REPLY:\s*([\s\S]*)$/i);

  let vibe = vibeMatch ? vibeMatch[1].trim().toLowerCase() : "observation";
  let mood = moodMatch ? moodMatch[1].trim() : "curious";
  let fit = fitMatch ? fitMatch[1].trim() : "High fit";
  let takeaway = takeawayMatch ? takeawayMatch[1].trim() : "";
  let intent = intentMatch ? intentMatch[1].trim() : (options.isPostQuestion ? "Analogy" : "Perspective");

  // Clean tags
  vibe = vibe.replace(/^\[+/, "").replace(/\]+$/, "").trim().toLowerCase();
  mood = mood.replace(/^\[+/, "").replace(/\]+$/, "").trim().toLowerCase();
  fit = fit.replace(/^\[+/, "").replace(/\]+$/, "").trim();
  takeaway = takeaway.replace(/^\[+/, "").replace(/\]+$/, "").trim();
  intent = intent.replace(/^\[+/, "").replace(/\]+$/, "").trim();

  if (hasHeaderTags && (!replyMatch || !replyMatch[1].trim())) {
    return { text: "", takeaway, intent, mood, fit, vibe, qualityFlags: ["blank"] };
  }

  let rawReply = replyMatch ? replyMatch[1].trim() : textToParse;
  const qualityFlags = replyQualityFlags(rawReply, options);
  // Keep multiline prose, but stop before another output block or a model self-check.
  const footer = rawReply.search(/^[ \t]*(?:(?:VIBE|MOOD|FIT|TAKEAWAY|INTENT|REPLY):|(?:check(?:ing)? )?character count(?: for (?:the )?reply)?\s*:)/im);
  if (footer >= 0) {
    rawReply = rawReply.slice(0, footer).trim();
    if (!qualityFlags.includes("metadata")) qualityFlags.push("metadata");
  }

  if (options.isPostQuestion) rawReply = rawReply.replace(/\s*\r?\n\s*/g, " ");

  // Preserve content while enforcing display constraints.
  const rendered = renderReplyFormat(rawReply, options.maxLen, options.allowEmoji);
  const text = lintReply(
    rendered,
    options.maxLen,
    options.userTake || "",
    options.allowEmoji !== false
  );

  if (text && rendered !== rawReply && !options.userTake?.trim() && options.threadComments?.length) {
    // A different trailing reaction doesn't make copied bytes an original reply.
    const message = (value: string) => value.replace(/[\s\p{S}\uFE0F\u200D]+/gu, "").toLowerCase();
    const candidate = message(text);
    if (candidate && options.threadComments.some(comment => message(comment.text) === candidate)) {
      return { text: "", takeaway, intent, mood, fit, vibe, qualityFlags: ["copied_reply"] };
    }
  }

  // Reject a whole default reply that asks for context without using the image.
  if (options.imageOnly && !options.userTake?.trim() && !options.allowQuestion) {
    const body = text.replace(/^(?:hey|hi|hello)\b[^,!?\n]{0,40}[,!?]\s*/i, "")
      .replace(/[\s\p{P}\p{S}\uFE0F\u200D]+$/gu, "");
    if (/^(?:what['’]?s (?:the story|going on|happening)(?: (?:behind|with|in))? (?:this|that|here|this image|this photo)|(?:can you )?(?:tell me more|give (?:me )?(?:more )?context))$/i.test(body)) {
      return { text: "", takeaway, intent, mood, fit, vibe, qualityFlags: ["generic_question"] };
    }
  }
  // A wrapper or truncated suffix can conceal a repeat until cleanup.
  if (text !== rawReply && options.regenerate) {
    const cleaned = replyQualityFlags(text, options);
    if (cleaned.includes("duplicate") && !qualityFlags.includes("duplicate")) qualityFlags.push("duplicate");
  }
  return { text, takeaway, intent, mood, fit, vibe, qualityFlags };
}

/**
 * Clean provider formatting and apply reply limits.
 */
export function lintReply(
  rawText: string,
  maxLen = 280,
  userTake = "",
  allowEmoji = true
): string {
  if (!rawText) return "";
  let text = cleanProse(rawText.trim());

  // 1. Strip markdown fences
  text = text.replace(/^```[a-z]*\r?\n?/i, "").replace(/\r?\n?```$/i, "").trim();

  // 2. Strip surrounding quotation marks or brackets
  let prev = "";
  do {
    prev = text;
    text = text.trim();
    if (
      (text.startsWith('"') && text.endsWith('"')) ||
      (text.startsWith("'") && text.endsWith("'")) ||
      (text.startsWith("“") && text.endsWith("”")) ||
      (text.startsWith("‘") && text.endsWith("’")) ||
      (text.startsWith("[") && text.endsWith("]"))
    ) {
      text = text.slice(1, -1).trim();
    }

  } while (text !== prev);

  // Emoji handling
  const safeTake = String(userTake || "");
  if (allowEmoji === false) {
    text = text.replace(/(?:\p{Extended_Pictographic}[\uFE0F\p{Emoji_Modifier}]*\u200D?)+|\p{Regional_Indicator}{2}|\p{Emoji_Modifier}/gu, "");
  } else {
    const allowedHype = new Set(safeTake.match(/[✨🚀🤝]/gu) || []);
    if (!allowedHype.has("✨")) text = text.replace(/✨\uFE0F?/gu, "");
    if (!allowedHype.has("🚀")) text = text.replace(/🚀\uFE0F?/gu, "");
    if (!allowedHype.has("🤝")) {
      // Strip handshake including any skin-tone modifier or multi-tone ZWJ sequence (e.g. 🤝🏻, 🫱🏻‍🫲🏼).
      text = text.replace(/🤝[\uFE0F\p{Emoji_Modifier}]*|🫱[\uFE0F\p{Emoji_Modifier}]?\u200D🫲[\uFE0F\p{Emoji_Modifier}]?/gu, "");
    }
  }
  // Remove any orphaned skin-tone modifiers or dangling ZWJ joiners.
  text = text
    .replace(/(?<!\p{Emoji_Modifier_Base})\p{Emoji_Modifier}/gu, "")
    .replace(/(?:^|\s)\u200D+|\u200D+(?=\s|$)/gu, (m) => (m.startsWith(" ") ? " " : ""));

  // Generated replies may contain a model preamble or canned hook.
  // Never apply this to draft edits or strip wording the writer supplied.
  const opener = /^(?:here['’]s (?:the thing|(?:a|your) (?:suggested )?reply)|great (?:post|question)|love this)[!.,:]+\s+/iu;
  const hook = text.match(opener)?.[0];
  if (hook && text.length > hook.length && !safeTake.toLowerCase().includes(hook.replace(/[!.,:\s]+$/u, "").toLowerCase())) {
    text = text.slice(hook.length);
  }

  // Strip forced skeptical punchlines and stock internet clichés
  const forcedClosers = [
    /\s*(?:and|but|so)?\s*(?:what'?s|where'?s|what is|where is) the catch\b[^.?!]*(?:[.?!]+)?\s*$/i,
    /\s*(?:and|but|so)?\s*nothing is ever free(?: on the internet)?\b[^.?!]*(?:[.?!]+)?\s*$/i,
    /\s*(?:but|and|so)?\s*(?:it|this) sounds? too good to be true\b[^.?!]*(?:[.?!]+)?\s*$/i,
  ];
  for (const closer of forcedClosers) {
    if (closer.test(safeTake)) continue;
    const trimmed = text.replace(closer, "").trim();
    if (trimmed !== text && trimmed.length >= 20) text = trimmed;
  }

  // Normalize whitespace
  text = text.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  // Clamp to character limit at sentence or word boundary if over limit
  if (text.length > maxLen) {
    let end = 0;
    for (const { segment } of new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text)) {
      if (end + segment.length > maxLen) break;
      end += segment.length;
    }
    const sentenceSlice = text.slice(0, end);
    const lastPeriod = Math.max(
      sentenceSlice.lastIndexOf("."),
      sentenceSlice.lastIndexOf("?"),
      sentenceSlice.lastIndexOf("!")
    );
    if (lastPeriod > Math.floor(maxLen * 0.55)) {
      text = sentenceSlice.slice(0, lastPeriod + 1).trim();
    } else {
      const lastSpace = sentenceSlice.lastIndexOf(" ");
      if (lastSpace > Math.floor(maxLen * 0.4)) {
        text = sentenceSlice.slice(0, lastSpace).trim();
      } else {
        text = sentenceSlice.trim();
      }
    }
  }


  return text;
}

/**
 * Bigram Jaccard Novelty & Freshness Scorer
 */
export function calculateNovelty(newText: string, prevDrafts: string[] = []): number {
  if (!prevDrafts || prevDrafts.length === 0 || !newText) return 100;
  const normalize = (value: string) => value.normalize("NFC").toLowerCase().trim().replace(/\s+/gu, " ");
  const grams = (value: string) => {
    const words = normalize(value).match(/[\p{L}\p{M}\p{N}]+/gu) || [];
    return new Set(words.length < 3 ? words : words.slice(1).map((word, i) => words[i] + " " + word));
  };
  const current = grams(newText);
  let closest = 0;
  for (const draft of prevDrafts) {
    if (normalize(newText) === normalize(draft)) return 0;
    const prior = grams(draft);
    const shared = [...current].filter(g => prior.has(g)).length;
    if (shared) closest = Math.max(closest, shared / (current.size + prior.size - shared));
  }
  return Math.round(100 * (1 - closest));
}
