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

function lintReply(rawText, maxLen = 280, userTake = '') {
  if (!rawText) return '';
  let text = rawText.trim();

  // 1. Strip markdown fences or blocks
  text = text.replace(/^```[a-z]*\r?\n?/i, '').replace(/\r?\n?```$/i, '').trim();

  // 2. Strip surrounding quotation marks
  if ((text.startsWith('"') && text.endsWith('"')) ||
      (text.startsWith('\'') && text.endsWith('\'')) ||
      (text.startsWith('“') && text.endsWith('”'))) {
    text = text.slice(1, -1).trim();
  }

  // 3. Deterministic Em Dash and En Dash elimination (Anti-AI Law)
  text = text.replace(/\s*[—–]\s*/g, ', ');
  text = text.replace(/\s*--\s*/g, ', ');

  // 4. Strip AI-default emojis (🤝, ✨, 🚀, 💡, 🙌, 🔥) unless explicitly present in userTake
  const allowedEmojis = new Set((userTake.match(/[🤝✨🚀💡🙌🔥]/gu) || []));
  const aiEmojis = ['🤝', '✨', '🚀', '💡', '🙌', '🔥'];
  for (const emoji of aiEmojis) {
    if (!allowedEmojis.has(emoji)) {
      text = text.replaceAll(emoji, '');
    }
  }

  // 5. Strip hollow praise openers
  text = text.replace(/^(great post|incredible insights?|love this|so sleek!?)[!,.]*\s*/i, '');

  // 6. Normalize whitespace and clean up double punctuation
  text = text.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  text = text.replace(/,\s*,/g, ',').replace(/,\s*\./g, '.').replace(/\.\s*\./g, '.');

  // 7. Clamp to character limit at sentence or word boundary
  if (text.length > maxLen) {
    const sentenceSlice = text.slice(0, maxLen);
    const lastPeriod = Math.max(sentenceSlice.lastIndexOf('.'), sentenceSlice.lastIndexOf('?'), sentenceSlice.lastIndexOf('!'));
    if (lastPeriod > 60) {
      text = sentenceSlice.slice(0, lastPeriod + 1).trim();
    } else {
      const lastSpace = sentenceSlice.lastIndexOf(' ');
      if (lastSpace > 40) {
        text = sentenceSlice.slice(0, lastSpace).trim();
      } else {
        text = sentenceSlice.trim();
      }
    }
  }

  return text;
}

const TONE_INSTRUCTIONS = {
  'My Voice': `TONE INSTRUCTION: MY VOICE.
Adhere directly to the user's saved Voice Profile and natural cadence anchors. Match the post's tone authentically without forcing any artificial persona. Write like the user writing naturally on X.`,

  'Normal': `TONE INSTRUCTION: NORMAL (RELAXED & GROUNDED).
Write like a real person having a normal, grounded, everyday conversation on X.
CRITICAL ANTI-OVERWORK DIRECTIVE: Do NOT force every reply to be an edgy one-liner, viral hook, or clever mic-drop. Match the energy of the post naturally. Speak as an authentic human peer in a casual room—genuine, natural, unpretentious.`,

  'Sharp': `TONE INSTRUCTION: SHARP & ANALYTICAL.
Direct, analytical insight. Cut straight to the core tradeoff, contrarian reality, or counter-intuitive mechanic. Confident, concise, and intellectually sharp without being rude.`,

  'Witty': `TONE INSTRUCTION: WITTY & LIGHT.
Light, dry humor, subtle irony, or clever callback to the author's setup. Keep it natural, self-aware, and understated. ZERO forced puns, slapstick jokes, or cringe engagement-bait banter.`,

  'Supportive': `TONE INSTRUCTION: SUPPORTIVE & PEER CAMARADERIE.
Warm, encouraging peer reply. Validate their progress, shared reality, or lived experience. Sound like a thoughtful colleague in the trenches. ZERO empty sycophantic praise or hollow cheerleading.`
};

const LENGTH_INSTRUCTIONS = {
  'Short': `LENGTH CONSTRAINT: SHORT. Strictly 1 quick sentence or clause (≤ 100 characters, ~8–15 words). High-impact, zero conversational fluff.`,
  'Normal': `LENGTH CONSTRAINT: NORMAL. 1–2 natural conversational sentences (~120–200 characters, ~18–35 words). Balanced, grounded, complete thought.`,
  'Full': `LENGTH CONSTRAINT: FULL. 2–3 fuller, well-developed sentences (~200–270 characters, ~35–50 words). Provide a complete, thoughtful perspective or explanation when the post deserves more depth.`
};

const ANGLE_INSTRUCTIONS = {
  'Auto': `STRATEGY / ANGLE: AUTO (BEST FIT).
Silently examine the post context, key hook, and category, then adopt whichever conversational angle creates the strongest natural hook for the author to reply back:
- If numbers or contrasts are present, anchor to or build upon the comparison.
- If it's a technical post or debate, ask a pointed tradeoff question or provide respectful pushback.
- If it's a launch or link, give specific product reaction or testing feedback.
- If it's a story, validate with a relatable peer war story.`,

  'Add insight': `STRATEGY / ANGLE: ADD INSIGHT / RECEIPT.
Add a concrete observation, empirical gotcha, or missing data point that adds real substance. Avoid textbook definitions.`,

  'Question': `STRATEGY / ANGLE: SHARP QUESTION.
Ask an exact, pointed question about a specific technical, strategic, or real-world tradeoff that the author knows and will want to answer. NEVER ask passive filler questions like "What are your thoughts?".`,

  'Pushback': `STRATEGY / ANGLE: RESPECTFUL PUSHBACK.
Politely challenge the premise or highlight a crucial boundary condition or exception. Attack the idea with respect, never the author. Give the author a compelling reason to reply.`,

  'Relatable': `STRATEGY / ANGLE: RELATABLE STORY.
Validate the author's claim through a relatable, lived war story or shared barrier. Sound like a peer who has been in the exact same trenches.`,

  'Direct': `STRATEGY / ANGLE: DIRECT TAKE.
Provide a direct, zero-fluff take that addresses the core contrast or question head-on.`
};

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'POST_CONTEXT') {
    latestPost = message.post || null;
    return;
  }

  if (!['ANALYZE_VOICE', 'GENERATE_REPLY', 'REFINE_REPLY'].includes(message?.type)) return;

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
      const {
        post,
        postAuthor,
        authorHandle,
        cardContext,
        quoteContext,
        hasImage,
        hasVideo,
        imageAlt,
        images,
        take,
        profile,
        guidance,
        tone,
        length,
        angle,
        keyHook,
        category
      } = message;

      const toneKey = tone || 'My Voice';
      const toneInstruction = TONE_INSTRUCTIONS[toneKey] || TONE_INSTRUCTIONS['Normal'];

      const lengthKey = length || 'Normal';
      const lengthInstruction = LENGTH_INSTRUCTIONS[lengthKey] || LENGTH_INSTRUCTIONS['Normal'];

      const angleKey = angle || 'Auto';
      const angleInstruction = ANGLE_INSTRUCTIONS[angleKey] || ANGLE_INSTRUCTIONS['Auto'];

      const isNormalOrMyVoice = (toneKey === 'Normal' || toneKey === 'My Voice');
      const coreDirective = isNormalOrMyVoice ?
        `Write like a real person having a normal, grounded conversation on X.
Do NOT force every reply to be an edgy one-liner, viral hook, or clever mic-drop. Match the energy of the post naturally. Speak as an authentic human peer in a casual room—genuine, natural, unpretentious.` :
        `Write an authentic, high-impact reply matching the specified tone that contributes substantive value and compels the author to reply back.`;

      const mediaFlags = [];
      if (hasImage) mediaFlags.push('Image attached' + (imageAlt ? ` (alt text: "${imageAlt}")` : ''));
      if (hasVideo) mediaFlags.push('Video attached');
      const mediaInfo = mediaFlags.join(', ');

      const prompt = `You are an expert X (Twitter) ghostwriter and conversational strategist.
Your mission is to draft ONE exceptional, authentic reply to the post below.

CRITICAL DIRECTIVE:
${coreDirective}
Do NOT write generic praise, summaries, or AI engagement bait.

THE "BELONGS ONLY UNDER THIS POST" RULE:
The reply MUST reference specific details, constraints, tools, or concepts from the post.
${keyHook ? `Anchor directly to this specific hook / contrast from the post: "${keyHook}"` : ''}
If the reply could be pasted under 10 other posts in this niche and still make sense, it is a FAILURE.

ORIGINAL POST CONTEXT:
Author: @${authorHandle || 'author'} ${postAuthor ? `(${postAuthor})` : ''}
Content: "${post || ''}"
${keyHook ? `Detected Key Hook / Contrast: "${keyHook}"` : ''}
${category ? `Post Category: ${category}` : ''}
${cardContext ? `Link Preview Card: "${cardContext}"` : ''}
${quoteContext ? `Quoted Post: "${quoteContext}"` : ''}
${mediaInfo ? `Media Attached: ${mediaInfo}` : ''}
${images?.length ? `Image URLs: ${images.join(', ')}` : ''}

USER INTENT & VOICE:
- User's Saved Voice Profile (Tone, Rhythm & Real Anchors):
${profile || 'Crisp, thoughtful, conversational X style.'}

- Custom Guidance / Constraints:
${guidance || 'None'}

- User's Optional Angle / Point:
${take || 'None supplied. Find the single most valuable conversational gap in the post.'}

TONE & PACING:
${toneInstruction}

${lengthInstruction}

CONVERSATIONAL ANGLE:
${angleInstruction}

NEGATIVE CONSTRAINTS (STRICT ANTI-AI LAW):
1. ZERO EM DASHES (—) OR EN DASHES (–) OR DOUBLE HYPHENS (--). Use periods, commas, or separate sentences.
2. ZERO HOLLOW PRAISE: Never start with "Great post!", "Love this!", "So inspiring!", or "That website is so sleek! ✨". Jump straight into the core point.
3. ZERO PASSIVE QUESTIONS: Never end with "What are your thoughts?", "Curious to hear your take", or "Care to share more?". If asking a question, ask about a specific technical or strategic tradeoff.
4. ZERO AI VOCABULARY: Banned words: "delve", "testament", "tapestry", "game-changer", "landscape", "pivotal", "nuance", "beacon", "revolutionize".
5. NO FORMULAIC CONTRASTS: Avoid "It's not just about X; it's about Y".
6. NO FORCED TRIADS: Avoid lists of three parallel adjectives or verbs.
7. ZERO DEFAULT AI EMOJIS: Do not append 🤝, ✨, 🚀, 💡, 🙌, or 🔥 unless explicitly requested in user thought.
8. NO FABRICATING FACTS: Never invent personal credentials or fake metrics.

OUTPUT REQUIREMENT:
Output ONLY the raw reply text. No quotation marks, no preamble, no meta-explanation.`;

      const result = await callGeminiWithFallback(ai, REPLY_MODEL, prompt);
      const text = lintReply(result.text || '', 280, take);
      sendResponse({ text });
      return;
    }

    if (message.type === 'REFINE_REPLY') {
      const {
        draft,
        action,
        post,
        authorHandle,
        cardContext,
        quoteContext,
        profile,
        guidance,
        take
      } = message;

      let actionInstruction = '';
      switch (action) {
        case 'shorter':
          actionInstruction = 'Cut this draft down to its bare essence. Make it ultra-concise (under 75 characters, 6–14 words) while preserving its core punch.';
          break;
        case 'punchier':
          actionInstruction = 'Make this draft punchier. Remove any preamble or weak opening. Start immediately with the active verb, core metric, or sharp observation. Make every word hit hard.';
          break;
        case 'question':
          actionInstruction = 'Turn or sharpen this draft into an exact, pointed tradeoff question that the author will feel compelled to answer. Avoid generic questions like "what are your thoughts?".';
          break;
        case 'pushback':
          actionInstruction = 'Rework this draft into respectful, nuanced pushback. Point out a specific real-world exception, boundary condition, or counter-example to the post. Challenge the idea, never the author.';
          break;
        case 'new_angle':
          actionInstruction = 'Generate a completely different, fresh angle to reply to this post that avoids the approach taken in the previous draft.';
          break;
        default:
          actionInstruction = 'Refine and polish this reply to be more natural, human, and impactful.';
      }

      const prompt = `You are an expert X reply editor.
Rewrite the draft reply below according to the specific refinement instruction.

REFINEMENT INSTRUCTION: ${actionInstruction}

ORIGINAL POST:
Author: @${authorHandle || 'author'}
Content: "${post || ''}"
${cardContext ? `Link Preview Card: "${cardContext}"` : ''}
${quoteContext ? `Quoted Post: "${quoteContext}"` : ''}

CURRENT DRAFT TO REVISE:
"${draft || ''}"

USER VOICE PROFILE & ANCHORS:
${profile || 'Crisp, thoughtful, conversational X style.'}

CUSTOM RULES:
${guidance || 'None'}

ANTI-AI LAW:
- Zero em dashes (—) or en dashes (–) or double hyphens (--).
- Zero banned AI words (delve, testament, game-changer, landscape, pivotal, tapestry, nuance).
- Zero hollow praise or generic "what are your thoughts?" filler.
- Zero hype emojis (🤝, ✨, 🚀, 💡, 🙌, 🔥).
- Output ONLY the refined reply text with no quotation marks, no preamble, and no explanation.`;

      const result = await callGeminiWithFallback(ai, REPLY_MODEL, prompt);
      const text = lintReply(result.text || '', 280, take);
      sendResponse({ text });
      return;
    }
  })().catch(error => {
    sendResponse({ error: error.message || 'Gemini request failed.' });
  });

  return true;
});
