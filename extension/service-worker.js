let latestPost = null;

chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
});

const PROFILE_MODEL =
  typeof __GEMINI_PROFILE_MODEL__ !== "undefined" && __GEMINI_PROFILE_MODEL__
    ? __GEMINI_PROFILE_MODEL__
    : "gemini-3.6-flash";

const REPLY_MODEL =
  typeof __GEMINI_REPLY_MODEL__ !== "undefined" && __GEMINI_REPLY_MODEL__
    ? __GEMINI_REPLY_MODEL__
    : "gemini-3.5-flash-lite";

async function callGeminiWithFallback(ai, preferredModel, contents, config = { temperature: 1.1 }) {
  const models = [
    ...new Set(
      [
        preferredModel,
        "gemini-3.6-flash",
        "gemini-3.8-flash",
        "gemini-3.1-flash-lite",
        "gemini-2.5-flash",
      ].filter(Boolean),
    ),
  ];
  let lastError = null;

  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents,
          config,
        });
        return response;
      } catch (err) {
        lastError = err;
        const msg = (err?.message || "").toLowerCase();
        const status = err?.status || err?.statusCode || 0;

        const isMissingModel =
          msg.includes("not found") ||
          msg.includes("404") ||
          msg.includes("unsupported") ||
          msg.includes("does not exist");
        if (isMissingModel) {
          break; // Try next sibling model
        }

        const isTransient =
          status === 503 ||
          status === 429 ||
          msg.includes("503") ||
          msg.includes("429") ||
          msg.includes("unavailable") ||
          msg.includes("high demand") ||
          msg.includes("resource_exhausted") ||
          msg.includes("overloaded") ||
          msg.includes("fetch failed") ||
          msg.includes("network");

        if (isTransient && attempt === 0) {
          const delay = 750 + Math.floor(Math.random() * 300);
          await new Promise((resolve) => setTimeout(resolve, delay));
          continue; // Retry once on same model
        }

        // Second failure or non-transient error: fall through to next model
        break;
      }
    }
  }

  const lastMsg = (lastError?.message || "").toLowerCase();
  if (
    lastMsg.includes("503") ||
    lastMsg.includes("429") ||
    lastMsg.includes("unavailable") ||
    lastMsg.includes("high demand") ||
    lastMsg.includes("resource_exhausted") ||
    lastMsg.includes("overloaded")
  ) {
    throw new Error("Gemini is momentarily busy — click Shape my reply to retry.");
  }

  throw lastError || new Error("Gemini API call failed.");
}

const STATEMENT_ANGLES = [
  "ANGLE 1 (The Underlying Irony / System Paradox): Focus on the funny, frustrating, or unexpected irony between common expectations and real-world reality.",
  "ANGLE 2 (The Downstream Human / Lived Reality): Focus on the day-to-day human experience, personal trade-offs, burnout, or the relatable lived friction.",
  "ANGLE 3 (The Overlooked Root Cause / Institutional Gap): Focus on the gap between legacy rules, institutions, or habits vs the new environment.",
  "ANGLE 4 (The Second-Order Future / What Next): Focus on where this leads next. If this trend continues, what does the future look like in 2–3 years?",
];

const QUESTION_ANGLES = [
  "ANGLE 1 (The Vivid Analogy): Connect the question to an intuitive, memorable real-world comparison or metaphor that clarifies it instantly. Zero counter-questions.",
  "ANGLE 2 (The Paradigm Shift / First Principles): Reframe the premise from first principles. Address the deeper reality behind the question. Zero counter-questions.",
  "ANGLE 3 (The Down-to-Earth Pragmatic Reality Check): Give a grounded, no-nonsense take on practical constraints and execution. Zero counter-questions.",
  "ANGLE 4 (The Contrarian Angle): Challenge the consensus assumption behind the question with an unexpected, thoughtful perspective. Zero counter-questions.",
];

function isQuestionPost(postText) {
  if (!postText) return false;
  const s = postText.trim();
  if (/\?/.test(s)) return true;
  return /^(if\b.*?\b(what|how|would|will)|what|why|how|who|where|when|which|is it|can\b|could\b|do you|would\b|anyone\b)/i.test(s);
}

const TACTIC_INSTRUCTIONS = {
  auto: "TACTIC: AUTO. Dynamically choose the highest-converting reply angle based on post context (insight, curiosity, or lived reality).",
  value_first: "TACTIC: VALUE FIRST. Deliver an immediate, concrete insight, actionable mental model, or practical solution without preamble.",
  curiosity: "TACTIC: CURIOSITY. React with genuine intrigue and ask a sharp, thought-provoking question that makes the author want to reply.",
  social_proof: "TACTIC: SOCIAL PROOF / METRICS. Ground your reply in real-world benchmarks, concrete numbers, or observed data from the field.",
  problem_fix: "TACTIC: PROBLEM -> FIX. Pinpoint the exact root bottleneck or hidden problem in the author's setup and suggest a sharp, realistic fix.",
  question: "TACTIC: SHARP QUESTION. Ask an exact, pointed question about a key tradeoff, edge case, or non-obvious consequence.",
  mini_story: "TACTIC: MINI STORY. Share a 1-sentence lived war story or personal experience that validates or contrasts with the author's point.",
  contrarian: "TACTIC: CONTRARIAN. Respectfully push back against the consensus view with high conviction and a clear reason or counter-example.",
  direct: "TACTIC: DIRECT. Cut straight to the point with zero filler. Crisp, high-density take or answer.",
};

function resolveTacticInstruction(tactic) {
  const key = String(tactic || "auto").toLowerCase().replace(/\s+/g, "_");
  return TACTIC_INSTRUCTIONS[key] || TACTIC_INSTRUCTIONS.auto;
}

function resolveSpinInstruction(spin) {
  const key = String(spin || "steady").toLowerCase();
  return key.includes("provocative")
    ? "SPIN: PROVOCATIVE. Edgy, high-conviction perspective that challenges assumptions and sparks debate."
    : "SPIN: STEADY. Balanced, thoughtful, constructive tone.";
}

function resolvePitchInstruction(pitch) {
  const key = String(pitch || "off").toLowerCase();
  return key.includes("soft")
    ? "PITCH: SOFT. Naturally bridge the conversation to your bio/project if relevant, without being pushy."
    : "PITCH: OFF. Zero self-promotion or product pitching. Pure peer conversation.";
}

const TONE_INSTRUCTIONS = {
  friendly: `TONE: FRIENDLY & CONVERSATIONAL (NORMAL PEER).
Warm, approachable peer camaraderie. Talk directly to the author like a smart friend in the same space. Validate their point casually with specific details from their post, and keep the dialogue flowing naturally.`,

  casual: `TONE: CASUAL & RELAXED.
Everyday, unforced human peer talk. Like texting a smart friend on Twitter. Down-to-earth, genuine reaction, zero pretense, natural light banter.`,

  sharp: `TONE: SHARP & ANALYTICAL.
Direct, counter-intuitive insight. Cut straight to the core tradeoff, paradox, or reality without being rude. High conviction, crisp, and intellectually sharp.`,

  witty: `TONE: WITTY & LIGHT.
Dry humor, playful tease, or self-aware callback playing off the author's setup. Understated and natural. ZERO forced puns or slapstick jokes.`,

  bold: `TONE: BOLD & CONTRARIAN.
Decisive, high-conviction perspective that challenges the consensus or stands out in the replies.`,

  empathetic: `TONE: EMPATHETIC & VALIDATING.
Supportive, lived-experience peer perspective. Validate the real hurdle, mystery, or experience. Thoughtful and grounded.`,

  pro: `TONE: PROFESSIONAL / EXPERT.
Concise, industry-grounded insight. Focused on practical execution, architecture, tradeoffs, or real-world outcomes. Clear and authoritative without jargon.`,
};

function resolveToneInstruction(tone, isPostQuestion = false) {
  const key = String(tone || "").toLowerCase();
  if (key.includes("casual")) {
    return isPostQuestion
      ? "TONE: CASUAL & RELAXED. Everyday human talk on X. Answer the author's question with a crisp take or down-to-earth analogy. Zero pretense. ZERO counter-questions."
      : TONE_INSTRUCTIONS.casual;
  }
  if (key.includes("sharp") || key.includes("analytical")) {
    return isPostQuestion
      ? "TONE: SHARP & ANALYTICAL. Direct, counter-intuitive answer to their question. Cut straight to the core tradeoff, paradox, or reality. High conviction and intellectually sharp. ZERO counter-questions."
      : TONE_INSTRUCTIONS.sharp;
  }
  if (key.includes("witty") || key.includes("humor")) {
    return isPostQuestion
      ? "TONE: WITTY & LIGHT. Dry humor or clever analogy playing off the author's question. Understated and natural. ZERO forced puns. ZERO counter-questions."
      : TONE_INSTRUCTIONS.witty;
  }
  if (key.includes("bold") || key.includes("contrarian")) {
    return isPostQuestion
      ? "TONE: BOLD & CONTRARIAN. Decisive, high-conviction answer that challenges the premise or consensus on this question. ZERO counter-questions."
      : TONE_INSTRUCTIONS.bold;
  }
  if (key.includes("empathetic") || key.includes("supportive")) {
    return isPostQuestion
      ? "TONE: EMPATHETIC & GROUNDED. Supportive, lived-experience answer validating the question. Thoughtful and grounded. ZERO counter-questions."
      : TONE_INSTRUCTIONS.empathetic;
  }
  if (key.includes("pro") || key.includes("expert")) {
    return isPostQuestion
      ? "TONE: PROFESSIONAL / EXPERT. Concise, industry-grounded answer to their question focused on mechanics, architecture, or real-world tradeoffs. Clear and authoritative. ZERO counter-questions."
      : TONE_INSTRUCTIONS.pro;
  }
  return isPostQuestion
    ? "TONE: FRIENDLY & ENGAGING. Warm, approachable peer camaraderie. Answer their question directly with a relatable analogy or warm perspective. ZERO counter-questions."
    : TONE_INSTRUCTIONS.friendly;
}

function resolveStyleInstruction(style) {
  const key = String(style || "").toLowerCase();
  if (key.includes("sharp")) {
    return "STYLE: SHARP & PUNCHY. Active verbs, high intellectual density, tight pacing.";
  }
  if (key.includes("expert")) {
    return "STYLE: EXPERT & NUANCED. Seasoned insider perspective, highlighting non-obvious mechanics.";
  }
  return "STYLE: PLAIN & NATURAL. Grounded, everyday vocabulary. No purple prose, no complex rhetorical flourishes.";
}

function resolveLengthConstraints(length, isPostQuestion = false) {
  const key = String(length || "").toLowerCase();
  if (key.includes("short")) {
    return {
      instruction: isPostQuestion
        ? "LENGTH: SHORT (~90–140 characters, ~14–22 words). 1 crisp, punchy direct take or vivid analogy answering their question. NEVER ask another question. DO NOT exceed 140 characters."
        : "LENGTH: SHORT (~110–155 characters, ~18–26 words). Exactly 2 natural conversational sentences: 1 relatable peer reaction + 1 engaging question or sharp reflection. DO NOT exceed 160 characters.",
      maxLen: 160,
    };
  }
  if (key.includes("full") || key.includes("long")) {
    return {
      instruction: isPostQuestion
        ? "LENGTH: FULL (~200–260 characters, ~32–42 words). Complete, thoughtful perspective or mental model answering their question with reasoning. NEVER ask another question. DO NOT exceed 260 characters."
        : "LENGTH: FULL (~210–265 characters, ~32–44 words). Complete, thoughtful perspective with lived nuance, specific reference to the post, and a concluding thought. DO NOT exceed 270 characters.",
      maxLen: 270,
    };
  }
  return {
    instruction: isPostQuestion
      ? "LENGTH: MEDIUM (~140–190 characters, ~22–30 words). 1 insightful perspective or analogy answering their question + 1 grounded observation. NEVER ask another question. DO NOT exceed 190 characters."
      : "LENGTH: MEDIUM (~150–210 characters, ~24–34 words). 2–3 flowing conversational sentences: 1 relatable peer reaction + 1 grounded observation or engaging question. DO NOT exceed 215 characters.",
    maxLen: 215,
  };
}

function lintReply(rawText, maxLen = 280, userTake = '', allowEmoji = true, isPostQuestion = false, allowQuestion = false) {
  if (!rawText) return '';
  let text = rawText.trim();

  // 1. Strip markdown fences or blocks
  text = text.replace(/^```[a-z]*\r?\n?/i, '').replace(/\r?\n?```$/i, '').trim();

  // 2. Aggressively strip surrounding quotation marks or square brackets repeatedly
  let prev;
  do {
    prev = text;
    text = text.trim();
    if (
      (text.startsWith('"') && text.endsWith('"')) ||
      (text.startsWith('\'') && text.endsWith('\'')) ||
      (text.startsWith('“') && text.endsWith('”')) ||
      (text.startsWith('‘') && text.endsWith('’')) ||
      (text.startsWith('[') && text.endsWith(']'))
    ) {
      text = text.slice(1, -1).trim();
    }
    text = text.replace(/^\[+/, '').replace(/\]+$/, '').trim();
  } while (text !== prev);

  // 3. Deterministic Em Dash and En Dash elimination (Anti-AI Law)
  text = text.replace(/\s*[—–]\s*/g, ', ');
  text = text.replace(/\s*--\s*/g, ', ');

  // 4. Emoji handling
  if (allowEmoji === false) {
    // Strip all pictographic emojis
    text = text.replace(/\p{Extended_Pictographic}/gu, '');
  } else {
    // Strip only AI-default hype emojis (✨, 🚀, 🤝) unless present in userTake
    const allowedHype = new Set((userTake.match(/[✨🚀🤝]/gu) || []));
    for (const emoji of ['✨', '🚀', '🤝']) {
      if (!allowedHype.has(emoji)) {
        text = text.replaceAll(emoji, '');
      }
    }
  }

  // 5. Strip hollow praise openers
  text = text.replace(/^(great post|incredible insights?|love this|so sleek!?)[!,.]*\s*/i, '');

  // 6. Safeguard for Question Posts: Never end with or deflect with a counter-question unless explicitly requested!
  if (isPostQuestion && !allowQuestion && text.includes('?')) {
    let cleaned = text.replace(
      /\s*\b(?:what|why|how|who|where|when|which|is it|is that|can|could|do you|would|anyone|are we|right|tell me)\b[^?]*\?\s*$/i,
      ''
    ).trim();

    if (cleaned.endsWith('?')) {
      const lastPunct = Math.max(cleaned.lastIndexOf('.'), cleaned.lastIndexOf('!'));
      if (lastPunct > 20) {
        cleaned = cleaned.slice(0, lastPunct + 1).trim();
      } else {
        cleaned = cleaned.replace(/\?+$/, '');
      }
    }

    if (cleaned.length >= 20) {
      text = cleaned;
    } else {
      text = text.replace(/\?+$/, '');
    }
  }

  // 7. Normalize whitespace and clean up double punctuation
  text = text.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  text = text.replace(/,\s*,/g, ',').replace(/,\s*\./g, '.').replace(/\.\s*\./g, '.');

  // 8. Clamp to character limit at sentence or word boundary if over limit
  if (text.length > maxLen) {
    const sentenceSlice = text.slice(0, maxLen);
    const lastPeriod = Math.max(sentenceSlice.lastIndexOf('.'), sentenceSlice.lastIndexOf('?'), sentenceSlice.lastIndexOf('!'));
    if (lastPeriod > Math.floor(maxLen * 0.55)) {
      text = sentenceSlice.slice(0, lastPeriod + 1).trim();
    } else {
      const lastSpace = sentenceSlice.lastIndexOf(' ');
      if (lastSpace > Math.floor(maxLen * 0.4)) {
        text = sentenceSlice.slice(0, lastSpace).trim();
      } else {
        text = sentenceSlice.trim();
      }
    }
  }

  // 9. Final bracket & quote clean
  text = text.replace(/^\[+/, '').replace(/\]+$/, '').trim();
  return text;
}

function calculateNovelty(newText, prevDrafts) {
  if (!prevDrafts || prevDrafts.length === 0 || !newText) return 100;
  const tokenize = (s) =>
    (s || "")
      .toLowerCase()
      .replace(/[^\w\s]/g, "")
      .split(/\s+/)
      .filter(Boolean);
  const newWords = tokenize(newText);
  if (newWords.length < 3) return 100;

  const newBigrams = new Set();
  for (let i = 0; i < newWords.length - 1; i++) {
    newBigrams.add(`${newWords[i]}_${newWords[i + 1]}`);
  }

  const prevBigrams = new Set();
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
    prevDrafts.map((d) => tokenize(d)[0]).filter(Boolean),
  );
  const sameOpenerPenalty = prevOpeners.has(newWords[0]) ? 12 : 0;

  const ratio = overlap / newBigrams.size;
  const score = Math.round((1 - ratio) * 100) - sameOpenerPenalty;
  return Math.max(50, Math.min(100, score));
}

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
        style,
        length,
        allowEmoji = true,
        useMyVoice = true,
        tactic = 'auto',
        pitch = 'off',
        spin = 'steady',
        algoMode = false,
        previousDrafts
      } = message;

      let userProfile = (profile || "").trim();
      let userGuidance = (guidance || "").trim();

      if (useMyVoice !== false) {
        if (!userProfile) {
          const stored = await chrome.storage.local.get([
            "voiceProfile",
            "voiceProfileMarkdown",
            "customInstructions",
          ]);
          userProfile = (
            stored.voiceProfile ||
            stored.voiceProfileMarkdown ||
            ""
          ).trim();
          if (!userGuidance) {
            userGuidance = (stored.customInstructions || "").trim();
          }
        }
      } else {
        userProfile = "";
      }

      const mediaFlags = [];
      if (hasImage) mediaFlags.push('Image attached' + (imageAlt ? ` (alt text: "${imageAlt}")` : ''));
      if (hasVideo) mediaFlags.push('Video attached');
      const mediaInfo = mediaFlags.join(', ');

      const isPostQuestion = isQuestionPost(post);
      const toneInstruction = resolveToneInstruction(tone, isPostQuestion);
      const styleInstruction = resolveStyleInstruction(style);
      const lengthInfo = resolveLengthConstraints(length, isPostQuestion);
      const tacticInstruction = resolveTacticInstruction(tactic);
      const pitchInstruction = resolvePitchInstruction(pitch);
      const spinInstruction = resolveSpinInstruction(spin);

      const algoBlock = algoMode
        ? `======================================================
ALGO MODE ACTIVE (X THREAD RANKING OPTIMIZATION):
Optimize this reply specifically for X's open-source Heavy Ranker algorithm:
1. MAXIMIZE AUTHOR ENGAGEMENT (The +75x Multiplier): The single highest in-thread ranking signal on X is getting the original author to reply back. Frame this reply with an irresistible, non-obvious hook or conversational bridge that practically compels the author to respond.
2. DWELL TIME & SCROLL-STOPPING HOOK: Start with an immediate, high-contrast first 4-5 words that stop the scroll in the feed and pop out in notifications.
3. HIGH INFORMATION DENSITY: Every word must add signal. Deliver a quotable, bookmarkable perspective.
4. ZERO ALGO PENALTIES: Absolutely NO hashtags, NO links, NO generic praise ("great post"), and NO generic filler ("Thoughts?"). Strict human phrasing to avoid the "AI-generated" downvote penalty.
======================================================`
        : '';

      const emojiInstruction = allowEmoji !== false
        ? 'EMOJIS: Use 1–2 natural conversational emojis (e.g. 🤔, 😅, 👀, 💡, 😂) that fit everyday human texting habits on X. NEVER use artificial hype emojis (🤝, ✨, 🚀).'
        : 'EMOJIS: DO NOT use any emojis. Keep text 100% emoji-free.';

      const voiceBlock = userProfile
        ? `USER'S ADOPTED VOICE PROFILE (BASELINE PERSONA, CADENCE & REAL EXAMPLES):
${userProfile}

CRITICAL VOICE MANDATE:
You MUST adopt the user's authentic Voice Profile and Voice Anchors as the primary baseline foundation for rhythm, sentence length, and vocabulary habits. Blend the selected style (${style || 'Plain'}) and tone (${tone || 'Friendly'}) seamlessly into this personal voice.`
        : `VOICE STYLE:
Crisp, thoughtful, conversational X style.`;

      const postContextSection = `POST CONTEXT:
Post: "${post || ''}"
${authorHandle ? `Author: @${authorHandle}${postAuthor ? ` (${postAuthor})` : ''}` : ''}
${cardContext ? `Link Preview: ${cardContext}` : ''}
${quoteContext ? `Quoted Post: ${quoteContext}` : ''}
${mediaInfo ? `Media: ${mediaInfo}` : ''}
${images?.length ? `Post Image URLs: ${images.join(', ')}` : ''}`;

      const angleList = isPostQuestion ? QUESTION_ANGLES : STATEMENT_ANGLES;
      const draftIndex = (previousDrafts || []).length;
      // Guarantee high diversity even on initial generation or refresh
      const randomSeed = Math.floor(Math.random() * angleList.length);
      const angleIndex = (previousDrafts && previousDrafts.length > 0)
        ? (draftIndex % angleList.length)
        : randomSeed;
      const currentAngle = angleList[angleIndex];

      const questionRuleBlock = isPostQuestion
        ? `======================================================
CRITICAL RULE: THIS POST IS ASKING A QUESTION!
Author's question: "${post || ''}"

MANDATORY RULES FOR ANSWERING QUESTIONS:
1. NEVER ANSWER A QUESTION WITH ANOTHER QUESTION!
   - Do NOT include any question mark (?) anywhere in your reply.
   - Do NOT ask counter-questions (e.g. "What will it solve?", "What do you think?", "Could it have emotions?"). Replying to a question with a question sounds evasive and low-effort.
2. ANSWER DIRECTLY with ONE of these 3 winning formats:
   - FORMAT A (VIVID ANALOGY): Connect the author's question to a memorable real-world comparison or intuitive mental picture that immediately demystifies it.
   - FORMAT B (PARADIGM SHIFT / MENTAL MODEL): Reframe what they are asking from first principles, pointing out the non-obvious assumption behind the question.
   - FORMAT C (CRISP DIRECT TAKE): Deliver a high-conviction answer rooted in practical reality.
3. INTENT MUST BE: Analogy, Take, or Perspective (NEVER Question).
======================================================`
        : `======================================================
CORE CONVERSATIONAL ENGINE FOR STATEMENT POSTS:
When replying to an observation, claim, story, or debate:
1. THE 2-BEAT CONVERSATIONAL STRUCTURE (MANDATORY FOR NATURAL REPLIES):
   - BEAT 1 (PEER REACTION): Start with an authentic, relatable reaction validating, challenging, or laughing with the author's observation. Speak directly to the author as an engaged peer.
   - BEAT 2 (CONVERSATIONAL HOOK): EITHER ask a pointed, curiosity-driven question about an overlooked nuance, OR share a sharp, grounded perspective on the broader reality.
2. SPECIFICITY OVER GENERALITIES:
   - Reference the author's actual entities, numbers, tools, or examples directly from their post text.
   - NEVER give vague boilerplate that could fit under any random post.
   - Pass the Specificity Test: This reply must ONLY make sense under this exact post.
3. NATURAL BREATHING ROOM:
   - DO NOT write an isolated, detached 1-line slogan or bumper sticker.
   - Write 1–2 natural, flowing conversational sentences that sound like an effortless reply typed on a phone.
4. INTENT: Can be "Perspective", "Take", or "Question".
======================================================`;

      const diversityBlock =
        previousDrafts && previousDrafts.length > 0
          ? `PREVIOUS DRAFTS ALREADY WRITTEN FOR THIS POST (DO NOT REUSE):
${previousDrafts.map((d, i) => `${i + 1}. "${d}"`).join("\n")}

CRITICAL DIVERSITY & ANGLE SHIFT (MANDATORY):
You are STRICTLY FORBIDDEN from repeating the themes, keywords, or punchlines of the drafts above.
FOR THIS REGENERATION, YOU MUST EXPLORE THIS EXACT DIFFERENT ANGLE:
-> ${currentAngle}`
          : `CONVERSATIONAL FOCUS:
-> ${currentAngle}`;

      const prompt = `You are a specialist X (Twitter) reply-writing partner. Write ONE authentic, human reply that belongs uniquely in this conversation.

${questionRuleBlock}

2. SPONTANEOUS NATURAL HUMAN CONVERSATION:
   - Talk like a real, smart peer casually speaking their mind on X.
   - Never sound like an omniscient professor, textbook, or cynical know-it-all.
   - Zero pretense, completely grounded.
3. ENGAGE THE ACTUAL TOPIC:
   - Talk about the actual subject of the post.
   - Never force out-of-context memes or unrelated jargon unless the post is explicitly about that topic.
4. VOICE CADENCE:
   - Adopt the cadence, rhythm, and sentence brevity from the Voice Profile, adapting naturally to the post.

${postContextSection}

USER'S OPTIONAL THOUGHT / ANGLE:
${take || 'None supplied. Find the single most engaging conversational gap in the post.'}

${voiceBlock}

CUSTOM GUIDANCE:
${userGuidance || 'None'}

${tacticInstruction}
${spinInstruction}
${pitchInstruction}
${toneInstruction}
${styleInstruction}
${lengthInfo.instruction}
${emojiInstruction}

${diversityBlock}

${algoBlock}

${algoMode ? 'ALGO MODE ACTIVE: Maximize probability of author reply and dwell time on X. Avoid any external links or hashtags.\n' : ''}ANTI-AI LAW:
- Zero em dashes (—) or en dashes (–) or double hyphens (--).
- Zero banned AI words (delve, testament, game-changer, landscape, pivotal, tapestry, nuance).
- Zero hollow praise ("Great post!", "Love this!").
- Zero generic filler questions ("What are your thoughts?", "Care to share?").
- Zero skull/cynical death emojis (💀) or depressing dismissive remarks.

OUTPUT FORMAT:
Return EXACTLY these five lines. Do NOT use brackets, quotation marks, or markdown code blocks:
MOOD: One lowercase word describing the author's sentiment (e.g. frustrated, curious, skeptical, celebratory, analytical, thoughtful)
FIT: Pitch suitability (e.g. Okay fit for a pitch, High fit, Unfit for a pitch)
TAKEAWAY: One-line 4 to 8 word takeaway of the post
INTENT: ${algoMode ? 'Algo Rank' : (isPostQuestion ? 'Analogy (or Take, Perspective, Insight)' : 'Perspective (or Take, Insight, Question)')}
REPLY: Raw reply text`;

      const result = await callGeminiWithFallback(ai, REPLY_MODEL, prompt, { temperature: 1.15 });
      const rawOutput = (result.text || '').trim();

      const moodMatch = rawOutput.match(/MOOD:\s*([^\n]+)/i);
      const fitMatch = rawOutput.match(/FIT:\s*([^\n]+)/i);
      const takeawayMatch = rawOutput.match(/TAKEAWAY:\s*([^\n]+)/i);
      const intentMatch = rawOutput.match(/INTENT:\s*([^\n]+)/i);
      const replyMatch = rawOutput.match(/REPLY:\s*([\s\S]+)$/i);

      let mood = moodMatch ? moodMatch[1].trim() : 'curious';
      let fit = fitMatch ? fitMatch[1].trim() : 'Okay fit for a pitch';
      let takeaway = takeawayMatch ? takeawayMatch[1].trim() : '';
      let intent = intentMatch ? intentMatch[1].trim() : (isPostQuestion ? 'Analogy' : 'Perspective');
      let rawReply = replyMatch ? replyMatch[1].trim() : rawOutput;

      // Clean brackets and prefixes
      mood = mood.replace(/^\[+/, '').replace(/\]+$/, '').trim().toLowerCase();
      fit = fit.replace(/^\[+/, '').replace(/\]+$/, '').trim();
      takeaway = takeaway.replace(/^\[+/, '').replace(/\]+$/, '').trim();
      intent = intent.replace(/^\[+/, '').replace(/\]+$/, '').trim();
      rawReply = rawReply
        .replace(/^MOOD:[^\n]*\n?/i, '')
        .replace(/^FIT:[^\n]*\n?/i, '')
        .replace(/^TAKEAWAY:[^\n]*\n?/i, '')
        .replace(/^INTENT:[^\n]*\n?/i, '')
        .replace(/^REPLY:[^\n]*\n?/i, '')
        .trim();

      const text = lintReply(rawReply, lengthInfo.maxLen, take, allowEmoji, isPostQuestion, tactic === 'question');
      const freshness = calculateNovelty(text, previousDrafts);
      sendResponse({ text, takeaway, intent, mood, fit, freshness });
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
        take,
        tone,
        length,
        allowEmoji = true,
        useMyVoice = true,
        algoMode = false,
        previousDrafts
      } = message;

      let userProfile = (profile || "").trim();
      let userGuidance = (guidance || "").trim();

      if (useMyVoice !== false) {
        if (!userProfile) {
          const stored = await chrome.storage.local.get([
            "voiceProfile",
            "voiceProfileMarkdown",
            "customInstructions",
          ]);
          userProfile = (
            stored.voiceProfile ||
            stored.voiceProfileMarkdown ||
            ""
          ).trim();
          if (!userGuidance) {
            userGuidance = (stored.customInstructions || "").trim();
          }
        }
      } else {
        userProfile = "";
      }

      const isPostQuestion = isQuestionPost(post);
      const lengthInfo = resolveLengthConstraints(length, isPostQuestion && action !== 'question');

      let actionInstruction = '';
      let intent = 'Refined';
      switch (action) {
        case 'shorter':
          actionInstruction = isPostQuestion
            ? 'Cut this answer down to its bare essence (under 95 characters, 10–16 words) while preserving the core direct answer or analogy. ZERO counter-questions.'
            : 'Cut this draft down to its bare essence (under 95 characters, 10–16 words) while preserving its core punch.';
          break;
        case 'punchier':
          actionInstruction = isPostQuestion
            ? 'Make this answer punchier. Remove any preamble or weak opening. Start immediately with the active verb or vivid analogy. Make every word hit hard. ZERO counter-questions.'
            : 'Make this draft punchier. Remove any preamble or weak opening. Start immediately with the active verb or sharp observation. Make every word hit hard.';
          break;
        case 'more_human':
          actionInstruction = isPostQuestion
            ? 'Make this answer sound like a real person casually speaking their mind. Remove any stiff phrasing. Make it warm, spontaneous, and natural. ZERO counter-questions.'
            : 'Make this draft sound like a real person casually speaking their mind. Remove any stiff phrasing or robotic cadence. Make it warm, spontaneous, and natural.';
          break;
        case 'bolder':
          actionInstruction = 'Make this draft bolder and higher conviction. Take a decisive, contrarian, or clear stance without being rude.';
          break;
        case 'witty':
          actionInstruction = isPostQuestion
            ? 'Add light dry humor, subtle irony, or a clever analogy answering the author\'s question. Natural, understated, and human. ZERO counter-questions.'
            : 'Add light dry humor, subtle irony, or a playful tease off the author\'s premise. Natural, understated, and human.';
          break;
        case 'softer_pitch':
          actionInstruction = 'Soften any promotional or assertive edge. Make it warm, respectful, and peer-to-peer with zero hard pitch.';
          intent = 'Soft Pitch';
          break;
        case 'question':
          actionInstruction = 'Turn or sharpen this draft into an exact, pointed conversational question that the author will feel compelled to answer. Avoid generic questions.';
          intent = 'Question';
          break;
        default:
          actionInstruction = 'Refine and polish this reply to be more natural, human, and impactful.';
      }

      const emojiInstruction = allowEmoji !== false
        ? 'EMOJIS: Allow 1–2 natural conversational emojis (e.g. 🤔, 😅, 👀) where appropriate. No hype emojis (🤝, ✨, 🚀).'
        : 'EMOJIS: DO NOT use any emojis.';

      const voiceBlock = userProfile
        ? `USER'S ADOPTED VOICE PROFILE (BASELINE PERSONA & ANCHORS):
${userProfile}

CRITICAL VOICE MANDATE:
Retain the user's authentic voice, cadence, and rhythm while applying the requested refinement.`
        : `VOICE STYLE:
Crisp, thoughtful, conversational X style.`;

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

${voiceBlock}

CUSTOM RULES:
${userGuidance || 'None'}

${lengthInfo.instruction}
${emojiInstruction}

CRITICAL TOPIC RELEVANCE:
Engage with the post's actual subject. Do NOT force coding/programming jokes unless the original post is explicitly about coding.
${previousDrafts && previousDrafts.length > 0 ? `
ALREADY GENERATED FOR THIS POST (DO NOT REPEAT):
${previousDrafts.map((d, i) => `${i + 1}. "${d}"`).join('\n')}

CRITICAL DIVERSITY MANDATE:
You MUST generate a completely distinct reply.
1. DO NOT reuse the same opening words, phrasing, or syntax as any draft above.
2. DO NOT reuse any punchlines, questions, or metaphors from previous drafts.
3. Take a fresh, alternative angle on the author's premise.` : ''}

${algoMode ? 'ALGO MODE ACTIVE: Maximize probability of author reply and dwell time on X. Avoid any external links or hashtags.\n' : ''}ANTI-AI LAW:
- Zero em dashes (—) or en dashes (–) or double hyphens (--).
- Zero banned AI words (delve, testament, game-changer, landscape, pivotal, tapestry, nuance).
- Zero hollow praise or generic "what are your thoughts?" filler.
- Zero hype emojis (🤝, ✨, 🚀).
- Output ONLY the refined reply text with no quotation marks, no preamble, and no explanation.`;

      const result = await callGeminiWithFallback(ai, REPLY_MODEL, prompt, { temperature: 1.1 });
      const text = lintReply(result.text || '', lengthInfo.maxLen, take, allowEmoji, isPostQuestion, action === 'question');
      const freshness = calculateNovelty(text, previousDrafts);
      sendResponse({ text, intent, freshness });
      return;
    }
  })().catch((error) => {
    let msg = error?.message || 'Gemini request failed.';
    if (
      msg.includes('503') ||
      msg.includes('429') ||
      msg.includes('unavailable') ||
      msg.includes('high demand') ||
      msg.includes('busy') ||
      msg.includes('resource_exhausted') ||
      msg.startsWith('{')
    ) {
      msg = 'Gemini is momentarily busy — click Shape my reply to retry.';
    }
    sendResponse({ error: msg });
  });

  return true;
});
