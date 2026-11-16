let latestPost = null;

chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
});

const PROFILE_MODEL = typeof __GEMINI_PROFILE_MODEL__ !== 'undefined' && __GEMINI_PROFILE_MODEL__
  ? __GEMINI_PROFILE_MODEL__
  : 'gemini-3.6-flash';

const REPLY_MODEL = typeof __GEMINI_REPLY_MODEL__ !== 'undefined' && __GEMINI_REPLY_MODEL__
  ? __GEMINI_REPLY_MODEL__
  : 'gemini-3.5-flash-lite';

async function callGeminiWithFallback(ai, preferredModel, contents) {
  const models = [...new Set([preferredModel, 'gemini-2.5-flash', 'gemini-2.0-flash'].filter(Boolean))];
  let lastError = null;

  for (const model of models) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents
      });
      return response;
    } catch (err) {
      lastError = err;
      const msg = (err?.message || '').toLowerCase();
      if (msg.includes('not found') || msg.includes('404') || msg.includes('unsupported') || msg.includes('does not exist')) {
        continue;
      }
      throw err;
    }
  }

  throw lastError || new Error('Gemini API call failed.');
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'POST_CONTEXT') {
    latestPost = message.post || null;
    return;
  }

  if (!['ANALYZE_VOICE', 'GENERATE_REPLY'].includes(message?.type)) return;

  (async () => {
    const apiKey = typeof __GEMINI_API_KEY__ !== 'undefined' ? __GEMINI_API_KEY__ : '';
    if (!apiKey) {
      throw new Error('Set GEMINI_API_KEY in extension/.env, then run npm run build.');
    }

    const { GoogleGenAI } = await import('@google/genai');
    const ai = new GoogleGenAI({ apiKey });

    if (message.type === 'ANALYZE_VOICE') {
      const posts = (message.posts || [])
        .map(p => (typeof p === 'string' ? p : p?.text || '').trim())
        .filter(Boolean);

      const replies = (message.replies || [])
        .map(r => {
          if (typeof r === 'string') return r.trim();
          const txt = (r?.text || '').trim();
          return r?.reactingToMedia ? `[Reacting to visual media/image]: ${txt}` : txt;
        })
        .filter(Boolean);

      const prompt = `You are an expert stylometric voice profiler for X (Twitter).
Analyze these real writing samples and synthesize a rich, well-rounded, non-binding Markdown voice profile (~250–320 words) that combines behavioral rules with curated real examples.

PRIORITY WEIGHTING:
- REPLIES are the primary conversational signal (reveals conversational openings, banter, reactions, tone under dialogue, and visual media responses).
- ORIGINAL POSTS are the secondary signal (reveals broader vocabulary, framing habits, and thinking patterns).

CRITICAL NON-BINDING RULES:
1. Summarize underlying tendencies and instincts, NOT rigid templates, rules, or scripts.
2. Frame behavioral observations as flexible tendencies (e.g. "Tends to be direct...", "Often leads with...", "Frequently validates before adding perspective...") so future reply generation adapts naturally to whatever post the user is replying to rather than forcing one rigid persona.
3. NEVER copy topic facts from the samples into the behavioral rules.
4. Output strictly clean Markdown without enclosing the entire response in code fences or quotes. Keep length around ~250–320 words.

You MUST use these EXACT 5 section headers:

### Core Energy & Persona
- [3–4 specific bullets on natural tone, confidence level, intellectual stance, and perspective]

### Reply Instincts & Openers
- [3–4 bullets on how they react, agree, question, or banter—including how they keep visual/meme reactions punchy]

### Rhythm & Formatting
- [3 bullets on sentence length, casing habits, punctuation quirks, and emoji restraint]

### Natural Guardrails
- [3 bullets on what they never sound like—e.g. corporate jargon, artificial hype, sycophantic praise, robotic openers]

### Voice Anchors (Best Real Examples)
Mirror the cadence, brevity, and personality of these examples—never copy their topics:
[Select the 4 best, most representative replies and 2 best original posts from the provided samples that best showcase authentic voice. Avoid generic 1-word reactions. Format each chosen example as a clean blockquote:
> "[Exact text of chosen example]"]

WRITING SAMPLES TO ANALYZE:

REPLIES (PRIMARY CONVERSATIONAL SIGNAL):
${replies.length ? replies.map((r, i) => `${i + 1}. ${r}`).join('\n') : '(None provided)'}

ORIGINAL POSTS (SECONDARY VOCABULARY & FRAMING SIGNAL):
${posts.length ? posts.map((p, i) => `${i + 1}. ${p}`).join('\n') : '(None provided)'}`;

      const result = await callGeminiWithFallback(ai, PROFILE_MODEL, prompt);
      sendResponse({ profile: (result.text || '').trim() });
      return;
    }

    if (message.type === 'GENERATE_REPLY') {
      const prompt = `You are a specialist X reply-writing partner. Write a reply that belongs in this specific conversation.
Add a concrete observation, useful example, respectful counterpoint, or genuine question when it fits; do not default to empty praise or summary.
Preserve the user's natural voice tendencies and anchors described in the saved profile. Follow their optional thought if provided.
Never invent personal experience or facts. Keep it natural for X. Output ONLY the reply text with no quotation marks or meta commentary.

POST: ${message.post}

POST IMAGE URLS (inspect if accessible): ${(message.images || []).join(', ') || 'None'}

USER'S OPTIONAL THOUGHT: ${message.take || 'No extra thought supplied. Infer a relevant, modest contribution from the post and profile.'}

SAVED VOICE PROFILE (Tendencies, Guardrails & Real Anchors):
${message.profile || 'Crisp, thoughtful, conversational X style.'}

CUSTOM GUIDANCE: ${message.guidance || 'None'}
APPROACH: ${message.tone || 'My natural voice'}
LENGTH: ${message.length || 'Short'}`;

      const result = await callGeminiWithFallback(ai, REPLY_MODEL, prompt);
      sendResponse({ text: (result.text || '').trim() });
    }
  })().catch(error => {
    sendResponse({ error: error.message || 'Gemini request failed.' });
  });

  return true;
});
