import { Bindings } from "../types";
import { groqPool, GroqCallOptions } from "../providers/groq";
import { callNvidia, NvidiaCallOptions } from "../providers/nvidia";
import {
  buildAssistantMessageOutput,
  buildOpenAiChatMessagesInput,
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
  reasoning: string;
  provider: "groq" | "nvidia";
  model: string;
  fallbackUsed?: boolean;
  usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
  attempts: TelemetryAttempt[];
}

export class AiProviderError extends Error {
  constructor(
    message: string,
    public readonly provider: "groq" | "nvidia",
    public readonly model: string,
    options?: ErrorOptions & { attempts?: TelemetryAttempt[] }
  ) {
    super(message, options);
    this.name = "AiProviderError";
    this.attempts = options?.attempts || [];
  }
  public readonly attempts: TelemetryAttempt[];
}

/**
 * Unified AI Generation Service with modality-aware orchestration & failover:
 * 1. Video/GIF posts and live-web-enriched requests route directly to NVIDIA Nemotron
 *    (native video+audio and 262K context window without Groq's 8K TPM cap) first,
 *    with Groq as failover if NVIDIA fails.
 * 2. Images and text route to Groq Qwen 3.8 (with calibrated reasoning_effort
 *    and token budget so thinking never truncates replies) first, falling back to NVIDIA.
 * 3. Sanitizes output with deterministic anti-AI regex linter.
 * 4. Scores freshness / novelty against previous drafts.
 */
export async function executeGeneration(
  env: Bindings,
  options: {
    prompt: string;
    imageUrl?: string | null;
    imageUrls?: string[];
    videoUrl?: string | null;
    hasVideo?: boolean;
    isGif?: boolean;
    liveWebUsed?: boolean;
    tone?: string;
    maxLen: number;
    userTake?: string;
    allowEmoji?: boolean;
    isPostQuestion?: boolean;
    allowQuestion?: boolean;
    previousDrafts?: string[];
    preserveDraft?: boolean;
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
  let providerUsed: "groq" | "nvidia" = "groq";
  let fallbackUsed = false;
  let usage: UnifiedGenerationResult["usage"];

  const groqModel = options.groqModel || env.GROQ_MODEL || "qwen/qwen3.8-27b";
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

  const callGroqPrimary = async () => {
    const { resolvedEffort, resolvedMaxTokens } = buildGroqParams();
    return groqPool.call(
      {
        prompt: options.prompt,
        imageUrl: options.imageUrl,
        imageUrls: options.imageUrls,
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

  const callNvidiaCandidate = async (retries = 1) => {
    const { maxTokens, reasoningBudget } = buildNvidiaParams();
    return callNvidia(
      env.NVIDIA_API_KEY!,
      {
        prompt: options.prompt,
        imageUrl: options.imageUrl,
        imageUrls: options.imageUrls,
        videoUrl: safeVideoUrl,
        maxTokens,
        reasoningBudget,
        temperature: options.temperature,
        retries,
      },
      nvidiaModel
    );
  };

  const attempts: TelemetryAttempt[] = [];
  const createObsId = () => crypto.randomUUID().replace(/-/g, "").slice(0, 16);

  const runRecordedAttempt = async <T extends { text: string; reasoning: string; usage?: any; model: string }>(
    provider: "groq" | "nvidia",
    defaultModel: string,
    fn: () => Promise<T>
  ): Promise<T> => {
    const startedAtMs = Date.now();
    const attemptOrder = attempts.length + 1;
    const observationId = createObsId();
    const groqParams = buildGroqParams();
    const nvidiaParams = buildNvidiaParams();
    const modelParameters = provider === "groq"
      ? {
          temperature: options.temperature ?? 0.7,
          top_p: 0.95,
          max_tokens: groqParams.resolvedMaxTokens,
          ...(groqParams.resolvedEffort ? { reasoning_effort: groqParams.resolvedEffort } : {}),
        }
      : {
          temperature: options.temperature ?? 0.7,
          top_p: 0.95,
          max_tokens: nvidiaParams.maxTokens,
          reasoning_budget: nvidiaParams.reasoningBudget,
        };
    const attemptInput = buildOpenAiChatMessagesInput({
      prompt: options.prompt,
      imageUrl: options.imageUrl,
      imageUrls: options.imageUrls,
      videoUrl: provider === "nvidia" ? safeVideoUrl : null,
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
      attempts.push({
        observationId,
        attemptOrder,
        provider,
        model: defaultModel,
        outcome: isTimeout ? "timeout" : "failed",
        latencyMs: Math.max(0, endedAtMs - startedAtMs),
        startedAtMs,
        endedAtMs,
        statusCode: typeof err?.status === "number" ? err.status : undefined,
        errorMessage: err instanceof Error ? err.message : String(err),
        modelParameters,
        input: attemptInput,
      });
      throw err;
    }
  };

  const isHeavyPromptForGroq = Boolean(
    options.liveWebUsed &&
      (options.prompt.length > (hasAnyImage ? 5500 : 8500))
  );
  const preferNvidiaFirst = Boolean(
    !options.preserveDraft &&
      env.NVIDIA_API_KEY &&
      (isVideoPost || isHeavyPromptForGroq)
  );

  if (preferNvidiaFirst) {
    try {
      const nvidiaRes = await runRecordedAttempt("nvidia", nvidiaModel, () =>
        callNvidiaCandidate(groqPool.hasKeys() ? 0 : 1)
      );
      rawOutput = nvidiaRes.text;
      reasoning = nvidiaRes.reasoning;
      providerUsed = "nvidia";
      modelUsed = nvidiaRes.model;
      usage = nvidiaRes.usage;
    } catch (nvidiaErr) {
      console.warn("NVIDIA primary failed; evaluating Groq fallback.");
      if (groqPool.hasKeys()) {
        try {
          const groqRes = await runRecordedAttempt("groq", groqModel, callGroqPrimary);
          rawOutput = groqRes.text;
          reasoning = groqRes.reasoning;
          providerUsed = "groq";
          modelUsed = groqRes.model;
          fallbackUsed = true;
          usage = groqRes.usage;
        } catch (groqErr) {
          throw new AiProviderError("All configured AI providers failed.", "groq", groqModel, {
            cause: groqErr,
            attempts,
          });
        }
      } else {
        throw new AiProviderError("All configured AI providers failed.", "nvidia", nvidiaModel, {
          cause: nvidiaErr,
          attempts,
        });
      }
    }
  } else if (groqPool.hasKeys()) {
    try {
      const groqRes = await runRecordedAttempt("groq", groqModel, callGroqPrimary);
      rawOutput = groqRes.text;
      reasoning = groqRes.reasoning;
      providerUsed = "groq";
      modelUsed = groqRes.model;
      usage = groqRes.usage;
    } catch (groqErr) {
      console.warn("Groq provider failed; evaluating fallback.");
      if (env.NVIDIA_API_KEY) {
        try {
          const nvidiaRes = await runRecordedAttempt("nvidia", nvidiaModel, () => callNvidiaCandidate());
          rawOutput = nvidiaRes.text;
          reasoning = nvidiaRes.reasoning;
          providerUsed = "nvidia";
          modelUsed = nvidiaRes.model;
          fallbackUsed = true;
          usage = nvidiaRes.usage;
        } catch (nvidiaErr) {
          throw new AiProviderError("All configured AI providers failed.", "nvidia", nvidiaModel, {
            cause: nvidiaErr,
            attempts,
          });
        }
      } else {
        throw new AiProviderError("All configured AI providers failed.", "groq", groqModel, {
          cause: groqErr,
          attempts,
        });
      }
    }
  } else if (env.NVIDIA_API_KEY) {
    try {
      const nvidiaRes = await runRecordedAttempt("nvidia", nvidiaModel, () => callNvidiaCandidate());
      rawOutput = nvidiaRes.text;
      reasoning = nvidiaRes.reasoning;
      providerUsed = "nvidia";
      modelUsed = nvidiaRes.model;
      usage = nvidiaRes.usage;
    } catch (nvidiaErr) {
      throw new AiProviderError("All configured AI providers failed.", "nvidia", nvidiaModel, {
        cause: nvidiaErr,
        attempts,
      });
    }
  } else {
    throw new AiProviderError("No AI providers configured on backend.", "groq", groqModel, { attempts });
  }

  // Editing a user's draft must not run the generation linter, which can remove
  // punctuation, questions, or paragraphs the author intentionally included.
  if (options.preserveDraft) {
    const text = stripThinkTags(rawOutput).trim();
    if (!text) {
      if (attempts.length > 0) {
        attempts[attempts.length - 1].outcome = "failed";
        attempts[attempts.length - 1].errorMessage = "Empty provider result";
      }
      throw new AiProviderError("The provider returned an empty result.", providerUsed, modelUsed, { attempts });
    }
    return { text, takeaway: "", intent: "", mood: "", fit: "", vibe: "", freshness: calculateNovelty(text, options.previousDrafts || []), reasoning: "", provider: providerUsed, model: modelUsed, fallbackUsed, usage, attempts };
  }

  if (!reasoning) {
    const thinkMatch = rawOutput.match(/<think>([\s\S]*?)<\/think>/i);
    if (thinkMatch?.[1]) reasoning = thinkMatch[1].trim();
  }

  let shaped = shapeReply(rawOutput, options);
  // A rate-limited or malformed first pass should not become a blank draft.
  // Try the backup model once before charging the user for nothing.
  if (!shaped.text) {
    if (attempts.length > 0) {
      attempts[attempts.length - 1].outcome = "failed";
      attempts[attempts.length - 1].errorMessage = "Empty shaped output";
    }
    if (providerUsed === "groq" && env.NVIDIA_API_KEY) {
      try {
        const nvidiaRes = await runRecordedAttempt("nvidia", nvidiaModel, () => callNvidiaCandidate());
        rawOutput = nvidiaRes.text;
        reasoning = nvidiaRes.reasoning || reasoning;
        providerUsed = "nvidia";
        modelUsed = nvidiaRes.model;
        fallbackUsed = true;
        usage = nvidiaRes.usage;
        shaped = shapeReply(rawOutput, options);
      } catch (err) {
        throw new AiProviderError("The draft came back empty and fallback failed.", "nvidia", nvidiaModel, { cause: err, attempts });
      }
    } else if (providerUsed === "nvidia" && groqPool.hasKeys()) {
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

function shapeReply(
  rawOutput: string,
  options: {
    maxLen: number;
    userTake?: string;
    allowEmoji?: boolean;
    isPostQuestion?: boolean;
    allowQuestion?: boolean;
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
    return { text: "", takeaway, intent, mood, fit, vibe };
  }

  let rawReply = replyMatch ? replyMatch[1].trim() : textToParse;
  rawReply = rawReply
    .replace(/^(?:VIBE|MOOD|FIT|TAKEAWAY|INTENT|REPLY):[^\n]*(?:\r?\n|$)/gim, "")
    .trim();

  const firstBreak = rawReply.indexOf("\n");
  if (options.isPostQuestion && replyMatch) {
    // A provider may put each part of the answer on its own line.
    rawReply = rawReply.split(/\r?\n\s*(?:VIBE|MOOD|FIT|TAKEAWAY|INTENT|REPLY):/i)[0]
      .replace(/\s*\r?\n\s*/g, " ");
  } else if (firstBreak > 15) {
    rawReply = rawReply.slice(0, firstBreak).trim();
  }

  // Deterministic Anti-AI Linting
  const text = lintReply(
    rawReply,
    options.maxLen,
    options.userTake || "",
    options.allowEmoji !== false,
    options.isPostQuestion ?? false,
    options.allowQuestion ?? false
  );

  return { text, takeaway, intent, mood, fit, vibe };
}

/**
 * Deterministic Anti-AI Linter
 */
export function lintReply(
  rawText: string,
  maxLen = 280,
  userTake = "",
  allowEmoji = true,
  isPostQuestion = false,
  allowQuestion = false
): string {
  if (!rawText) return "";
  let text = rawText.trim();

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
    text = text.replace(/^\[+/, "").replace(/\]+$/, "").trim();
  } while (text !== prev);

  // 3. Em Dash and En Dash elimination (Anti-AI Law)
  text = text.replace(/\s*[—–]\s*/g, ", ");
  text = text.replace(/\s*--\s*/g, ", ");

  // 4. Staging Formulas & AI Rhetorical Formulas Purge
  text = text
    .replace(/\b(it'?s\s+)?not\s+just\s+about\s+([^,]+),\s*(it'?s\s+(also\s+)?about\s+)?/gi, "$2 and ")
    .replace(/\b(it'?s\s+)?not\s+just\s+([^,]+),\s*(it'?s\s+(also\s+)?)/gi, "$2 and ")
    .replace(/^at\s+its\s+core,\s*/i, "")
    .replace(/^here'?s\s+the\s+thing[:,\s]*/i, "")
    .replace(/^let\s+that\s+sink\s+in[:,\s]*/i, "")
    .replace(/^in\s+a\s+world\s+where\s*/i, "")
    .replace(/^the\s+reality\s+is[:,\s]*/i, "")
    .replace(/^it'?s\s+almost\s+as\s+if\s*/i, "");

  // 4b. Emoji handling
  const safeTake = String(userTake || "");
  if (allowEmoji === false) {
    text = text.replace(/\p{Extended_Pictographic}/gu, "");
  } else {
    const allowedHype = new Set(safeTake.match(/[✨🚀🤝]/gu) || []);
    for (const emoji of ["✨", "🚀", "🤝"]) {
      if (!allowedHype.has(emoji)) {
        text = text.replaceAll(emoji, "");
      }
    }
  }

  // 5. Strip hollow praise openers
  text = text.replace(/^(great post|incredible insights?|love this|so sleek!?)[!,.]*\s*/i, "");

  // 5b. Deterministic AI Tell & Buzzword Eradication
  text = text
    .replace(/\b(delve|tapestry|testament to|pivotal moment|evolving landscape|game-changer|beacon of|multifaceted|fosters|underscores)\b/gi, "")
    .replace(/\bserves as a\b/gi, "is a")
    .replace(/\bstands as a\b/gi, "is a")
    .replace(/\bserves as\b/gi, "is")
    .replace(/\bstands as\b/gi, "is")
    .replace(/\bboasts\b/gi, "has")
    .replace(/\bfeatures\b/gi, "has");

  // 5c. Strip forced skeptical punchlines and stock internet clichés
  const forcedClosers = [
    /\s*(?:and|but|so)?\s*(?:what'?s|where'?s|what is|where is) the catch\b[^.?!]*(?:[.?!]+)?\s*$/i,
    /\s*(?:and|but|so)?\s*nothing is ever free(?: on the internet)?\b[^.?!]*(?:[.?!]+)?\s*$/i,
    /\s*(?:but|and|so)?\s*(?:it|this) sounds? too good to be true\b[^.?!]*(?:[.?!]+)?\s*$/i,
  ];
  for (const closer of forcedClosers) {
    const trimmed = text.replace(closer, "").trim();
    if (trimmed !== text && trimmed.length >= 20) text = trimmed;
  }

  // 6. Safeguard for Question Posts: Never end with or deflect with a counter-question unless requested
  if (isPostQuestion && !allowQuestion && text.includes("?")) {
    let cleaned = text.replace(
      /\s*\b(?:what|why|how|who|where|when|which|is it|is that|can|could|do you|would|anyone|are we|right|tell me)\b[^?]*\?\s*$/i,
      ""
    ).trim();

    if (cleaned.endsWith("?")) {
      const lastPunct = Math.max(cleaned.lastIndexOf("."), cleaned.lastIndexOf("!"));
      if (lastPunct > 20) {
        cleaned = cleaned.slice(0, lastPunct + 1).trim();
      } else {
        cleaned = cleaned.replace(/\?+$/, "");
      }
    }

    if (cleaned.length >= 20) {
      text = cleaned;
    } else {
      text = text.replace(/\?+$/, "");
    }
  }

  // 7. Normalize whitespace and clean up double punctuation
  text = text.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  text = text.replace(/,\s*,/g, ",").replace(/,\s*\./g, ".").replace(/\.\s*\./g, ".");

  // 8. Clamp to character limit at sentence or word boundary if over limit
  if (text.length > maxLen) {
    const sentenceSlice = text.slice(0, maxLen);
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

  text = text.replace(/^\[+/, "").replace(/\]+$/, "").trim();
  return text;
}

/**
 * Bigram Jaccard Novelty & Freshness Scorer
 */
export function calculateNovelty(newText: string, prevDrafts: string[] = []): number {
  if (!prevDrafts || prevDrafts.length === 0 || !newText) return 100;
  const tokenize = (s: string) =>
    (s || "")
      .toLowerCase()
      .replace(/[^\w\s]/g, "")
      .split(/\s+/)
      .filter(Boolean);
  const newWords = tokenize(newText);
  if (newWords.length < 3) return 100;

  const newBigrams = new Set<string>();
  for (let i = 0; i < newWords.length - 1; i++) {
    newBigrams.add(`${newWords[i]}_${newWords[i + 1]}`);
  }

  const prevBigrams = new Set<string>();
  for (const prev of prevDrafts) {
    const pw = tokenize(prev);
    for (let i = 0; i < pw.length - 1; i++) {
      prevBigrams.add(`${pw[i]}_${pw[i + 1]}`);
    }
  }

  if (newBigrams.size === 0) return 100;

  let overlap = 0;
  for (const bg of newBigrams) {
    if (prevBigrams.has(bg)) overlap++;
  }

  const prevOpeners = new Set(
    prevDrafts.map((d) => tokenize(d)[0]).filter(Boolean)
  );
  const sameOpenerPenalty = prevOpeners.has(newWords[0]) ? 12 : 0;

  const ratio = overlap / newBigrams.size;
  const score = Math.round((1 - ratio) * 100) - sameOpenerPenalty;
  return Math.max(50, Math.min(100, score));
}
