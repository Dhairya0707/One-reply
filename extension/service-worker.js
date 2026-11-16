let latestPost = null;
chrome.runtime.onInstalled.addListener(() => chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }));
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'POST_CONTEXT') { latestPost = message.post || null; return; }
  if (!['ANALYZE_VOICE', 'GENERATE_REPLY'].includes(message?.type)) return;
  (async () => {
    const apiKey = __GEMINI_API_KEY__;
    if (!apiKey) throw new Error('Set GEMINI_API_KEY in extension/.env, then run npm run build.');
    const { GoogleGenAI } = await import('@google/genai');
    const ai = new GoogleGenAI({ apiKey });
    if (message.type === 'ANALYZE_VOICE') {
      const result = await ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: `Analyze these X writing samples and produce a compact, useful style guide for drafting replies in this user's voice. Keep observations evidence-based; label uncertainty. Do not copy phrases from samples. Return JSON only with keys voice_summary, sentence_style, vocabulary, tone, humor_and_emojis, reply_habits, avoid. Keep each value concise.\n\nORIGINAL POSTS:\n${(message.posts || []).join('\n---\n')}\n\nREPLIES:\n${(message.replies || []).join('\n---\n')}`
      });
      sendResponse({ profile: result.text || '' });
      return;
    }
    const result = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: `You are a specialist X reply-writing partner. Write a reply that belongs in this specific conversation. Add a concrete observation, useful example, respectful counterpoint, or genuine question when it fits; do not default to praise or summary. Preserve the user's voice using the saved profile. Follow their optional thought if provided. Never invent personal experience or facts. Keep it natural for X. Output only the reply.\n\nPOST: ${message.post}\n\nPOST IMAGE URLS (inspect if accessible): ${(message.images || []).join(', ')}\n\nUSER'S OPTIONAL THOUGHT: ${message.take || 'No extra thought supplied. Infer a relevant, modest contribution from the post and profile.'}\n\nSAVED VOICE PROFILE:\n${message.profile || 'No saved voice profile; use a natural concise X style.'}\n\nCUSTOM GUIDANCE: ${message.guidance || 'None'}\nAPPROACH: ${message.tone}\nLENGTH: ${message.length}`
    });
    sendResponse({ text: result.text || '' });
  })().catch(error => sendResponse({ error: error.message || 'Gemini request failed.' }));
  return true;
});
