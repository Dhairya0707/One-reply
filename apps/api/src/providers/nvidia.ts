/**
 * NVIDIA Nemotron NIM Fallback Provider
 * Activated when Groq key pool experiences rate-limiting or provider failure.
 */

export interface NvidiaCallOptions {
  prompt: string;
  imageUrl?: string | null;
  imageUrls?: string[];
  videoUrl?: string | null;
  maxTokens?: number;
  reasoningBudget?: number;
  temperature?: number;
  topP?: number;
  retries?: number;
  timeoutMs?: number;
  signal?: AbortSignal;
}

export interface NvidiaCallResult {
  text: string;
  reasoning: string;
  usage?: any;
  finishReason?: string;
  provider: "nvidia";
  model: string;
}

export async function callNvidia(
  apiKey: string,
  options: NvidiaCallOptions,
  model = "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning"
): Promise<NvidiaCallResult> {
  if (!apiKey) {
    throw new Error("No NVIDIA API key configured on backend.");
  }

  const content: any[] = [];
  const hasNativeVideo = Boolean(options.videoUrl && /^(https:\/\/|data:video\/)/i.test(options.videoUrl));

  if (hasNativeVideo) {
    content.push({
      type: "video_url",
      video_url: { url: options.videoUrl },
    });
  }

  content.push({ type: "text", text: options.prompt });

  // When a native MP4 video URL is attached, avoid sending the static video poster image
  // so NVIDIA Omni watches the full video stream rather than anchoring on frame 0.
  if (!hasNativeVideo) {
    const uniqueImages: string[] = [];
    for (const url of [options.imageUrl, ...(options.imageUrls || [])]) {
      if (typeof url === "string" && url && !uniqueImages.includes(url)) {
        uniqueImages.push(url);
        if (uniqueImages.length >= 4) break;
      }
    }
    for (const url of uniqueImages) {
      content.push({
        type: "image_url",
        image_url: { url },
      });
    }
  }

  const payload = {
    model,
    messages: [{ role: "user", content }],
    max_tokens: options.maxTokens ?? 1024,
    reasoning_budget: options.reasoningBudget ?? 0,
    stream: false,
    temperature: options.temperature ?? 0.7,
    top_p: options.topP ?? 0.95,
  };

  let lastError: any = null;
  for (let attempt = 0; attempt <= (options.retries ?? 1); attempt++) {
    try {
      const response = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
        signal: options.signal
          ? AbortSignal.any([options.signal, AbortSignal.timeout(options.timeoutMs ?? 20000)])
          : AbortSignal.timeout(options.timeoutMs ?? 20000),
      });

      if (!response.ok) {
        const errText = await response.text();
        const err = new Error(`NVIDIA HTTP ${response.status}: ${errText}`);
        (err as any).status = response.status;
        throw err;
      }

      const data: any = await response.json();
      const choice = data.choices?.[0];
      const text = (choice?.message?.content || "").trim();
      const reasoning = (choice?.message?.reasoning_content || "").trim();

      return {
        text,
        reasoning,
        usage: data.usage,
        finishReason: choice?.finish_reason,
        provider: "nvidia",
        model: data.model || model,
      };
    } catch (err: any) {
      lastError = err;
      if (options.signal?.aborted) break;
      const status = err?.status || 0;
      const isTransient = [429, 500, 502, 503, 504].includes(status);
      if (isTransient && attempt < (options.retries ?? 1)) {
        await new Promise((r) => setTimeout(r, 400));
        continue;
      }
      break;
    }
  }

  throw lastError || new Error("NVIDIA NIM API call failed");
}
