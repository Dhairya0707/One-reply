/**
 * NVIDIA Nemotron NIM Fallback Provider
 * Activated when Groq key pool experiences rate-limiting or provider failure.
 */

export interface NvidiaCallOptions {
  prompt: string;
  imageUrl?: string | null;
  maxTokens?: number;
  reasoningBudget?: number;
  temperature?: number;
  topP?: number;
  retries?: number;
}

export interface NvidiaCallResult {
  text: string;
  reasoning: string;
  usage?: any;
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
        provider: "nvidia",
        model: data.model || model,
      };
    } catch (err: any) {
      lastError = err;
      const status = err?.status || 0;
      const isTransient = status === 429 || status === 500 || status === 503;
      if (isTransient && attempt < (options.retries ?? 1)) {
        await new Promise((r) => setTimeout(r, 400));
        continue;
      }
      break;
    }
  }

  throw lastError || new Error("NVIDIA NIM API call failed");
}
