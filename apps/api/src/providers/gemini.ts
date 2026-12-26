export const geminiModel = "gemini-3.5-flash-lite";

function mediaPart(url: string, video: boolean) {
  const inline = /^data:(image\/(?:png|jpeg|webp)|video\/mp4);base64,([A-Za-z0-9+/=]+)$/i.exec(url);
  if (inline) return { inlineData: { mimeType: inline[1], data: inline[2] } };
  const asset = new URL(url);
  if (asset.protocol !== "https:" || asset.username || asset.password) throw new Error("Invalid media URL");
  const format = asset.searchParams.get("format") || asset.pathname.split(".").pop();
  const mimeType = video ? "video/mp4" : format === "png" || format === "webp" ? "image/" + format : "image/jpeg";
  return { fileData: { mimeType, fileUri: url } };
}

export async function callGemini(key: string, prompt: string, images: string[], video: string | null, signal: AbortSignal, maxOutputTokens = 2048) {
  const media = video ? [mediaPart(video, true)] : images.map(url => mediaPart(url, false));
  const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + geminiModel + ":generateContent", {
    method: "POST", signal,
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [...media, { text: prompt }] }],
      generationConfig: {
        maxOutputTokens,
        thinkingConfig: { thinkingLevel: "low" },
      },
    }),
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw Object.assign(new Error("Gemini HTTP " + response.status), {
      status: response.status, retryAfter: response.headers.get("retry-after"),
    });
  }
  const data = await response.json() as any;
  const candidate = data.candidates?.[0];
  const text = candidate?.content?.parts?.filter((p: any) => !p.thought).map((p: any) => p.text).join("").trim();
  if (!text || candidate.finishReason !== "STOP") {
    const finishReason = data.promptFeedback?.blockReason ?? candidate?.finishReason ?? "NO_CANDIDATE";
    throw Object.assign(new Error("Gemini returned no complete draft: " + finishReason), { finishReason });
  }
  const u = data.usageMetadata;
  return { provider: "gemini" as const, model: geminiModel, text: text as string, reasoning: "",
    usage: u && { prompt_tokens: u.promptTokenCount, completion_tokens: (u.candidatesTokenCount ?? 0) + (u.thoughtsTokenCount ?? 0),
      total_tokens: u.totalTokenCount, completion_tokens_details: { reasoning_tokens: u.thoughtsTokenCount } } };
}
