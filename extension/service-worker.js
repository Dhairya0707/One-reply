let latestPost = null;
chrome.runtime.onInstalled.addListener(() =>
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }),
);
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "POST_CONTEXT") {
    latestPost = message.post || null;
    chrome.storage.session.set({ latestPost });
    return;
  }
  if (message?.type !== "GENERATE_REPLY") return;
  (async () => {
    const apiKey = __GEMINI_API_KEY__;
    if (!apiKey)
      throw new Error(
        "Set GEMINI_API_KEY in extension/.env, then run npm run build.",
      );
    const { GoogleGenAI } = await import("@google/genai");
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: `You are a specialist X reply-writing partner. Write a reply that belongs in this specific conversation. Add a concrete observation, useful example, respectful counterpoint, or genuine question when it fits; do not default to praise or summary. Preserve the user's voice from the samples and follow their optional thought if provided. Never invent personal experience or facts. Keep it natural for X. Output only the reply.\n\nPOST: ${message.post}\n\nPOST IMAGE URLS (inspect if accessible): ${(message.images || []).join(", ")}\n\nUSER'S OPTIONAL THOUGHT: ${message.take || "No extra thought supplied. Infer a relevant, modest contribution from the post and writing samples."}\n\nSTYLE SAMPLES:\n${(message.samples || []).join("\n---\n")}\n\nCUSTOM GUIDANCE: ${message.guidance || "None"}\nAPPROACH: ${message.tone}\nLENGTH: ${message.length}`,
    });
    sendResponse({ text: response.text || "" });
  })().catch((error) =>
    sendResponse({ error: error.message || "Could not generate reply." }),
  );
  return true;
});
