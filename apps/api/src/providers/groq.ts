/**
 * Groq AI Provider Service
 * Supports up to 5 authorized Groq API keys with:
 * - Health tracking & round-robin selection
 * - Rate limit (429) cooldown tracking
 * - Transient error retries
 * - Token & model configuration
 */

export interface GroqCallOptions {
  maxAttempts?: number;
  signal?: AbortSignal;
  prompt: string;
  imageUrl?: string | null;
  imageUrls?: string[];
  maxTokens?: number;
  temperature?: number;
  topP?: number;
  reasoningEffort?: "none" | "low" | "medium" | "high";
  reasoningFormat?: "parsed" | "raw" | "hidden";
}

export interface GroqCallResult {
  text: string;
  reasoning: string;
  usage?: any;
  provider: "groq";
  keyIndexUsed: number;
  model: string;
}

export interface GroqRateLimitSnapshot {
  status: "active" | "rate_limited" | "invalid" | "error" | "unconfigured";
  statusCode: number | null;
  model: string;
  keyCount: number;
  latencyMs: number | null;
  checkedAt: string | null;
  requests: {
    limit: number | null;
    remaining: number | null;
    reset: string | null;
  };
  tokens: {
    limit: number | null;
    remaining: number | null;
    reset: string | null;
  };
  retryAfter: string | null;
  error?: string;
}

interface KeyHealth {
  key: string;
  failCount: number;
  coolingUntil: number; // timestamp ms
}

class GroqKeyPool {
  private keys: KeyHealth[] = [];
  private currentIndex = 0;
  private lastSnapshot: GroqRateLimitSnapshot | null = null;

  private parseIntHeader(val: string | null): number | null {
    if (!val) return null;
    const n = Number.parseInt(val, 10);
    return Number.isFinite(n) ? n : null;
  }

  private captureHeaders(response: Response, model: string, latencyMs: number) {
    const h = response.headers;
    const status: GroqRateLimitSnapshot["status"] =
      response.status === 200
        ? "active"
        : response.status === 429
          ? "rate_limited"
          : response.status === 401 || response.status === 403
            ? "invalid"
            : "error";

    this.lastSnapshot = {
      status,
      statusCode: response.status,
      model,
      keyCount: this.keys.length,
      latencyMs,
      checkedAt: new Date().toISOString(),
      requests: {
        limit: this.parseIntHeader(h.get("x-ratelimit-limit-requests")),
        remaining: this.parseIntHeader(h.get("x-ratelimit-remaining-requests")),
        reset: h.get("x-ratelimit-reset-requests"),
      },
      tokens: {
        limit: this.parseIntHeader(h.get("x-ratelimit-limit-tokens")),
        remaining: this.parseIntHeader(h.get("x-ratelimit-remaining-tokens")),
        reset: h.get("x-ratelimit-reset-tokens"),
      },
      retryAfter: h.get("retry-after"),
    };
  }

  getLastSnapshot(): GroqRateLimitSnapshot | null {
    return this.lastSnapshot;
  }

  initialize(keysString?: string, fallbackSingleKey?: string) {
    const rawKeys: string[] = [];
    if (keysString) {
      rawKeys.push(...keysString.split(",").map((k) => k.trim()).filter(Boolean));
    }
    if (fallbackSingleKey && !rawKeys.includes(fallbackSingleKey)) {
      rawKeys.push(fallbackSingleKey);
    }

    // Limit to at most 5 authorized keys
    const capped = rawKeys.slice(0, 5);
    this.keys = capped.map((key) => ({
      key,
      failCount: 0,
      coolingUntil: 0,
    }));
  }

  hasKeys(): boolean {
    return this.keys.length > 0;
  }

  getKeyCount(): number {
    return this.keys.length;
  }

  private getHealthyKey(): { item: KeyHealth; index: number } | null {
    if (this.keys.length === 0) return null;
    const now = Date.now();

    for (let i = 0; i < this.keys.length; i++) {
      const idx = (this.currentIndex + i) % this.keys.length;
      const candidate = this.keys[idx];
      if (candidate.coolingUntil <= now) {
        this.currentIndex = (idx + 1) % this.keys.length;
        return { item: candidate, index: idx };
      }
    }

    // If all keys are in cooldown, pick the one that cools earliest
    let earliest = this.keys[0];
    let earliestIdx = 0;
    for (let i = 1; i < this.keys.length; i++) {
      if (this.keys[i].coolingUntil < earliest.coolingUntil) {
        earliest = this.keys[i];
        earliestIdx = i;
      }
    }
    return { item: earliest, index: earliestIdx };
  }

  markRateLimited(index: number, cooldownMs = 15000) {
    if (this.keys[index]) {
      this.keys[index].failCount++;
      this.keys[index].coolingUntil = Date.now() + cooldownMs;
    }
  }

  markSuccess(index: number) {
    if (this.keys[index]) {
      this.keys[index].failCount = 0;
      this.keys[index].coolingUntil = 0;
    }
  }

  private buildReasoningParams(model: string, options: GroqCallOptions): Record<string, unknown> {
    if (model.startsWith("qwen/qwen3")) {
      const params: Record<string, unknown> = {};
      if (options.reasoningEffort) {
        params.reasoning_effort = options.reasoningEffort;
      }
      if (options.reasoningFormat) {
        params.reasoning_format = options.reasoningFormat;
      } else if (options.reasoningEffort === "none") {
        params.reasoning_format = "hidden";
      }
      return params;
    }
    if (model.startsWith("openai/gpt-oss-")) {
      if (options.reasoningEffort && options.reasoningEffort !== "none") {
        return { reasoning_effort: options.reasoningEffort, include_reasoning: false };
      }
    }
    return {};
  }

  async call(
    options: GroqCallOptions,
    model = "qwen/qwen3.8-27b"
  ): Promise<GroqCallResult> {
    const content: any[] = [{ type: "text", text: options.prompt }];

    const uniqueImages: string[] = [];
    for (const url of [options.imageUrl, ...(options.imageUrls || [])]) {
      if (typeof url === "string" && url && !uniqueImages.includes(url)) {
        uniqueImages.push(url);
        if (uniqueImages.length >= 3) break;
      }
    }
    for (const url of uniqueImages) {
      content.push({
        type: "image_url",
        image_url: { url },
      });
    }

    const payload = {
      model,
      messages: [{ role: "user", content }],
      max_tokens: options.maxTokens ?? 400,
      stream: false,
      temperature: options.temperature ?? 0.7,
      top_p: options.topP ?? 0.95,
      ...this.buildReasoningParams(model, options),
    };

    let lastError: any = null;
    const attempts = Math.min(options.maxAttempts ?? Infinity, Math.max(this.keys.length, 1));
    for (let attempt = 0; attempt < attempts; attempt++) {
      const keyInfo = this.getHealthyKey();
      if (!keyInfo) break;
      const { item, index } = keyInfo;
      try {
        const startedAt = Date.now();
        const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${item.key}`,
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify(payload),
          signal: options.signal,
        });
        this.captureHeaders(response, model, Date.now() - startedAt);

        if (!response.ok) {
          const errText = await response.text();
          if (response.status === 429) this.markRateLimited(index, 20000);
          const err = new Error(`Groq HTTP ${response.status}: ${errText}`);
          (err as any).status = response.status;
          throw err;
        }

        const data: any = await response.json();
        const message = data.choices?.[0]?.message;
        const text = (message?.content || "").trim();
        const reasoning = (message?.reasoning || message?.reasoning_content || "").trim();
        this.markSuccess(index);

        return {
          text,
          reasoning,
          usage: data.usage,
          provider: "groq",
          keyIndexUsed: index,
          model: data.model || model,
        };
      } catch (err: any) {
        if (options.signal?.aborted) throw err;
        lastError = err;
        const status = err?.status || 0;
        // A rate-limited key is already cooling. The next attempt uses another key.
        if (status === 429) continue;
        if ((status === 500 || status === 503 || status === 0) && attempt < attempts - 1) {
          await new Promise((r) => setTimeout(r, 300));
          continue;
        }
        break;
      }
    }

    throw lastError || new Error("Groq API call failed");
  }
  async probeHealth(
    model = "qwen/qwen3.8-27b",
    runInferenceProbe = false
  ): Promise<GroqRateLimitSnapshot> {
    if (this.keys.length === 0) {
      return {
        status: "unconfigured",
        statusCode: null,
        model,
        keyCount: 0,
        latencyMs: null,
        checkedAt: new Date().toISOString(),
        requests: { limit: null, remaining: null, reset: null },
        tokens: { limit: null, remaining: null, reset: null },
        retryAfter: null,
      };
    }

    const key = this.keys[0].key;

    if (runInferenceProbe) {
      const startedAt = Date.now();
      try {
        const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${key}`,
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            model,
            messages: [{ role: "user", content: "OK" }],
            max_tokens: 1,
          }),
          signal: AbortSignal.timeout(8000),
        });
        this.captureHeaders(response, model, Date.now() - startedAt);
        return this.lastSnapshot!;
      } catch (err) {
        return {
          status: "error",
          statusCode: null,
          model,
          keyCount: this.keys.length,
          latencyMs: Date.now() - startedAt,
          checkedAt: new Date().toISOString(),
          requests: { limit: null, remaining: null, reset: null },
          tokens: { limit: null, remaining: null, reset: null },
          retryAfter: null,
          error: err instanceof Error ? err.message : "Probe failed",
        };
      }
    }

    // Free key-validity check (0 tokens) + merge any cached rate-limit headers
    const startedAt = Date.now();
    try {
      const res = await fetch("https://api.groq.com/openai/v1/models", {
        headers: { Authorization: `Bearer ${key}` },
        signal: AbortSignal.timeout(5000),
      });
      const latencyMs = Date.now() - startedAt;
      const status: GroqRateLimitSnapshot["status"] =
        res.status === 200
          ? "active"
          : res.status === 429
            ? "rate_limited"
            : res.status === 401 || res.status === 403
              ? "invalid"
              : "error";

      const cached = this.lastSnapshot;
      return {
        status,
        statusCode: res.status,
        model: cached?.model || model,
        keyCount: this.keys.length,
        latencyMs,
        checkedAt: cached?.checkedAt || new Date().toISOString(),
        requests: cached?.requests || { limit: null, remaining: null, reset: null },
        tokens: cached?.tokens || { limit: null, remaining: null, reset: null },
        retryAfter: cached?.retryAfter || null,
      };
    } catch (err) {
      return {
        status: "error",
        statusCode: null,
        model,
        keyCount: this.keys.length,
        latencyMs: Date.now() - startedAt,
        checkedAt: new Date().toISOString(),
        requests: { limit: null, remaining: null, reset: null },
        tokens: { limit: null, remaining: null, reset: null },
        retryAfter: null,
        error: err instanceof Error ? err.message : "Key check failed",
      };
    }
  }
}

export const groqPool = new GroqKeyPool();
