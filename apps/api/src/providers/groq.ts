/**
 * Groq AI Provider Service
 * Supports up to 5 authorized Groq API keys with:
 * - Health tracking & round-robin selection
 * - Rate limit (429) cooldown tracking
 * - Transient error retries
 * - Token & model configuration
 */

export interface GroqCallOptions {
  prompt: string;
  imageUrl?: string | null;
  maxTokens?: number;
  temperature?: number;
  topP?: number;
}

export interface GroqCallResult {
  text: string;
  reasoning: string;
  usage?: any;
  provider: "groq";
  keyIndexUsed: number;
  model: string;
}

interface KeyHealth {
  key: string;
  failCount: number;
  coolingUntil: number; // timestamp ms
}

class GroqKeyPool {
  private keys: KeyHealth[] = [];
  private currentIndex = 0;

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

  async call(
    options: GroqCallOptions,
    model = "qwen/qwen3.8-27b"
  ): Promise<GroqCallResult> {
    const keyInfo = this.getHealthyKey();
    if (!keyInfo) {
      throw new Error("No Groq API keys configured on backend.");
    }

    const { item, index } = keyInfo;
    const content: any[] = [{ type: "text", text: options.prompt }];

    if (options.imageUrl) {
      content.push({
        type: "image_url",
        image_url: { url: options.imageUrl },
      });
    }

    const payload = {
      model,
      messages: [{ role: "user", content }],
      max_tokens: options.maxTokens ?? 400,
      stream: false,
      temperature: options.temperature ?? 0.7,
      top_p: options.topP ?? 0.95,
    };

    let lastError: any = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${item.key}`,
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const errText = await response.text();
          if (response.status === 429) {
            this.markRateLimited(index, 20000);
          }
          const err = new Error(`Groq HTTP ${response.status}: ${errText}`);
          (err as any).status = response.status;
          throw err;
        }

        const data: any = await response.json();
        const text = (data.choices?.[0]?.message?.content || "").trim();
        this.markSuccess(index);

        return {
          text,
          reasoning: "",
          usage: data.usage,
          provider: "groq",
          keyIndexUsed: index,
          model: data.model || model,
        };
      } catch (err: any) {
        lastError = err;
        const status = err?.status || 0;
        const isTransient = status === 429 || status === 500 || status === 503;
        if (isTransient && attempt === 0) {
          await new Promise((r) => setTimeout(r, 300));
          continue;
        }
        break;
      }
    }

    throw lastError || new Error("Groq API call failed");
  }
}

export const groqPool = new GroqKeyPool();
