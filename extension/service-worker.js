let latestPost = null;

chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
});

const GROQ_MODEL =
  typeof __GROQ_MODEL__ !== "undefined" && __GROQ_MODEL__
    ? __GROQ_MODEL__
    : "qwen/qwen3.8-27b";

const NEMOTRON_MODEL =
  typeof __NVIDIA_MODEL__ !== "undefined" && __NVIDIA_MODEL__
    ? __NVIDIA_MODEL__
    : "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning";

async function urlToBase64DataUri(url) {
  try {
    if (!url || typeof url !== "string") return null;
    if (url.startsWith("data:")) return url;
    if (!url.startsWith("http://") && !url.startsWith("https://")) return null;

    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    const buffer = await blob.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    let binary = "";
    const chunkSize = 8192;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode.apply(
        null,
        bytes.subarray(i, i + chunkSize),
      );
    }
    const b64 = btoa(binary);
    const mime = blob.type || "image/jpeg";
    return `data:${mime};base64,${b64}`;
  } catch (e) {
    console.warn("Failed to convert image to base64 data URI:", e);
    return null;
  }
}

async function callGroq({
  prompt,
  imageUrl = null,
  maxTokens = 400,
  temperature = 0.7,
  topP = 0.95,
}) {
  const apiKey =
    typeof __GROQ_API_KEY__ !== "undefined" ? __GROQ_API_KEY__ : "";
  if (!apiKey) {
    throw new Error(
      "Set GROQ_API_KEY or GROQ_KEY in extension/.env, then run npm run build.",
    );
  }

  const content = [{ type: "text", text: prompt }];

  if (imageUrl) {
    const dataUri = await urlToBase64DataUri(imageUrl);
    if (dataUri) {
      content.push({
        type: "image_url",
        image_url: { url: dataUri },
      });
    }
  }

  const payload = {
    model: GROQ_MODEL,
    messages: [
      {
        role: "user",
        content,
      },
    ],
    max_tokens: maxTokens,
    stream: false,
    temperature,
    top_p: topP,
  };

  let lastError = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(
        "https://api.groq.com/openai/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify(payload),
        },
      );

      if (!response.ok) {
        const errText = await response.text();
        const err = new Error(`Groq error (${response.status}): ${errText}`);
        err.status = response.status;
        throw err;
      }

      const data = await response.json();
      const choice = data.choices?.[0];
      const msg = choice?.message;
      const text = (msg?.content || "").trim();

      return { text, reasoning: "", usage: data.usage };
    } catch (err) {
      lastError = err;
      const status = err?.status || 0;
      const msgStr = (err?.message || "").toLowerCase();
      const isTransient =
        status === 429 ||
        status === 503 ||
        status === 500 ||
        msgStr.includes("fetch failed");
      if (isTransient && attempt === 0) {
        await new Promise((r) => setTimeout(r, 250));
        continue;
      }
      break;
    }
  }

  const lastMsg = (lastError?.message || "").toLowerCase();
  if (
    lastMsg.includes("503") ||
    lastMsg.includes("429") ||
    lastMsg.includes("rate limit") ||
    lastMsg.includes("busy")
  ) {
    throw new Error(
      "Groq is momentarily busy — click Shape my reply to retry.",
    );
  }

  throw lastError || new Error("Groq request failed.");
}

async function callNemotron({
  prompt,
  imageUrl = null,
  reasoningBudget = 0,
  maxTokens = 4096,
  temperature = 0.7,
  topP = 0.95,
}) {
  const apiKey =
    typeof __NVIDIA_API_KEY__ !== "undefined" ? __NVIDIA_API_KEY__ : "";
  if (!apiKey) {
    throw new Error(
      "Set NVIDIA_API_KEY in extension/.env, then run npm run build.",
    );
  }

  // Stateless single-turn message payload: does NOT maintain or bloat context window length
  const content = [{ type: "text", text: prompt }];

  // Multimodal image intake: convert image URL to base64 data URI so NVIDIA's backend
  // receives the image directly without getting blocked by Twitter CDN hotlink protection
  if (imageUrl) {
    const dataUri = await urlToBase64DataUri(imageUrl);
    if (dataUri) {
      content.push({
        type: "image_url",
        image_url: { url: dataUri },
      });
    }
  }

  const payload = {
    model: NEMOTRON_MODEL,
    messages: [
      {
        role: "user",
        content,
      },
    ],
    max_tokens: maxTokens,
    reasoning_budget: reasoningBudget,
    stream: false,
    temperature,
    top_p: topP,
  };

  let lastError = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(
        "https://integrate.api.nvidia.com/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify(payload),
        },
      );

      if (!response.ok) {
        const errText = await response.text();
        const err = new Error(`Nemotron error (${response.status}): ${errText}`);
        err.status = response.status;
        throw err;
      }

      const data = await response.json();
      const choice = data.choices?.[0];
      const msg = choice?.message;
      const text = (msg?.content || "").trim();
      const reasoning = (msg?.reasoning_content || "").trim();

      return { text, reasoning, usage: data.usage };
    } catch (err) {
      lastError = err;
      const status = err?.status || 0;
      const msgStr = (err?.message || "").toLowerCase();
      const isTransient =
        status === 429 ||
        status === 503 ||
        status === 500 ||
        msgStr.includes("fetch failed");
      if (isTransient && attempt === 0) {
        await new Promise((r) => setTimeout(r, 400));
        continue;
      }
      break;
    }
  }

  const lastMsg = (lastError?.message || "").toLowerCase();
  if (
    lastMsg.includes("503") ||
    lastMsg.includes("429") ||
    lastMsg.includes("rate limit") ||
    lastMsg.includes("busy")
  ) {
    throw new Error(
      "AI engine is momentarily busy — click Shape my reply to retry.",
    );
  }

  throw lastError || new Error("NVIDIA NIM request failed.");
}

async function callLLM(options) {
  const hasGroq =
    typeof __GROQ_API_KEY__ !== "undefined" && Boolean(__GROQ_API_KEY__);
  const hasNvidia =
    typeof __NVIDIA_API_KEY__ !== "undefined" && Boolean(__NVIDIA_API_KEY__);

  if (hasGroq) {
    try {
      return await callGroq(options);
    } catch (err) {
      console.warn("Groq attempt failed, checking fallback:", err);
      if (hasNvidia) {
        console.info("Falling back to NVIDIA Nemotron...");
        return await callNemotron(options);
      }
      throw err;
    }
  }

  if (hasNvidia) {
    return await callNemotron(options);
  }

  throw new Error(
    "No API key configured. Add GROQ_KEY or NVIDIA_API_KEY to extension/.env and rebuild.",
  );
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
  direct: "TACTIC: DIRECT. Cut straight to the point with zero filler. Crisp, high-density take or answer.",
};

function resolveTacticInstruction(tactic) {
  const key = String(tactic || "auto").toLowerCase().replace(/\s+/g, "_");
  if (!key || key === "auto") return "";
  const map = {
    value_first: "TACTIC: Value first. Concrete insight without preamble.",
    curiosity: "TACTIC: Curiosity. Ask an intriguing, pointed question.",
    social_proof: "TACTIC: Real-world benchmark or field data.",
    problem_fix: "TACTIC: Pinpoint the root bottleneck and suggest a fix.",
    question: "TACTIC: Sharp conversational question.",
    mini_story: "TACTIC: 1-sentence lived experience or war story.",
    contrarian: "TACTIC: Contrarian. Respectful pushback against consensus.",
    direct: "TACTIC: Direct take. High density, zero filler.",
  };
  return map[key] || "";
}

function resolveSpinInstruction(spin) {
  const key = String(spin || "steady").toLowerCase();
  return key.includes("provocative")
    ? "SPIN: Provocative. Edgy, high-conviction perspective that challenges assumptions."
    : "";
}

function resolvePitchInstruction(pitch) {
  const key = String(pitch || "off").toLowerCase();
  return key.includes("soft")
    ? "PITCH: Soft. Naturally bridge to your project only if directly relevant."
    : "";
}

const TONE_INSTRUCTIONS = {
  friendly: "TONE: Friendly, warm peer camaraderie on X.",
  casual: "TONE: Casual, relaxed, everyday peer texting.",
  sharp: "TONE: Sharp, direct, analytical insight.",
  witty: "TONE: Witty, light humor, dry irony, playful banter.",
  bold: "TONE: Bold, high-conviction stance.",
  empathetic: "TONE: Empathetic, supportive, lived-experience perspective.",
  pro: "TONE: Professional, crisp, grounded execution insight.",
};

function resolveToneInstruction(tone, isPostQuestion = false) {
  const key = String(tone || "").toLowerCase();
  let baseTone = TONE_INSTRUCTIONS.friendly;
  if (key.includes("casual")) baseTone = TONE_INSTRUCTIONS.casual;
  else if (key.includes("sharp") || key.includes("analytical")) baseTone = TONE_INSTRUCTIONS.sharp;
  else if (key.includes("witty") || key.includes("humor")) baseTone = TONE_INSTRUCTIONS.witty;
  else if (key.includes("bold") || key.includes("contrarian")) baseTone = TONE_INSTRUCTIONS.bold;
  else if (key.includes("empathetic") || key.includes("supportive")) baseTone = TONE_INSTRUCTIONS.empathetic;
  else if (key.includes("pro") || key.includes("expert")) baseTone = TONE_INSTRUCTIONS.pro;

  return isPostQuestion ? `${baseTone} ZERO counter-questions.` : baseTone;
}

function resolveStyleInstruction(style) {
  const key = String(style || "").toLowerCase();
  if (key.includes("sharp")) return "STYLE: Sharp, active verbs, high density.";
  if (key.includes("expert")) return "STYLE: Expert, nuanced insider perspective.";
  return "";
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

  // 4. Staging Formulas & AI Rhetorical Formulas Purge (Fix 1)
  text = text
    .replace(/\b(it'?s\s+)?not\s+just\s+about\s+([^,]+),\s*(it'?s\s+(also\s+)?about\s+)?/gi, '$2 and ')
    .replace(/\b(it'?s\s+)?not\s+just\s+([^,]+),\s*(it'?s\s+(also\s+)?)/gi, '$2 and ')
    .replace(/^at\s+its\s+core,\s*/i, '')
    .replace(/^here'?s\s+the\s+thing[:,\s]*/i, '')
    .replace(/^let\s+that\s+sink\s+in[:,\s]*/i, '')
    .replace(/^in\s+a\s+world\s+where\s*/i, '')
    .replace(/^the\s+reality\s+is[:,\s]*/i, '')
    .replace(/^it'?s\s+almost\s+as\s+if\s*/i, '');

  // 4b. Emoji handling
  const safeTake = String(userTake || '');
  if (allowEmoji === false) {
    // Strip all pictographic emojis
    text = text.replace(/\p{Extended_Pictographic}/gu, '');
  } else {
    // Strip only AI-default hype emojis (✨, 🚀, 🤝) unless present in userTake
    const allowedHype = new Set((safeTake.match(/[✨🚀🤝]/gu) || []));
    for (const emoji of ['✨', '🚀', '🤝']) {
      if (!allowedHype.has(emoji)) {
        text = text.replaceAll(emoji, '');
      }
    }
  }

  // 5. Strip hollow praise openers
  text = text.replace(/^(great post|incredible insights?|love this|so sleek!?)[!,.]*\s*/i, '');

  // 5b. Deterministic AI Tell & Buzzword Eradication (WikiProject AI Cleanup)
  text = text
    .replace(/\b(delve|tapestry|testament to|pivotal moment|evolving landscape|game-changer|beacon of|multifaceted|fosters|underscores)\b/gi, '')
    .replace(/\bserves as a\b/gi, 'is a')
    .replace(/\bstands as a\b/gi, 'is a')
    .replace(/\bserves as\b/gi, 'is')
    .replace(/\bstands as\b/gi, 'is')
    .replace(/\bboasts\b/gi, 'has')
    .replace(/\bfeatures\b/gi, 'has');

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
Analyze these real writing samples and extract an ultra-crisp, actionable Markdown profile for rapid style mimicry.

CORE MANDATE:
- Prioritize RAW VOICE ANCHORS (cadence, sentence brevity, humor, openers) over lengthy abstract prose.
- Limit abstract tendencies to 5-6 high-impact behavioral bullets total.
- Output strictly clean Markdown without enclosing in code fences or quotes. Keep it high-density.

You MUST use these EXACT section headers:

### Core Persona & Instincts
- [5-6 concise bullets covering: conversational stance, confidence, opener habits, sentence length, and emoji restraint]

### Natural Guardrails
- [3 tight bullets on what they never sound like: corporate speak, generic praise, hollow questions]

### Voice Anchors (Authentic Cadence Mirrors)
Mirror the exact brevity, punchline style, and rhythm of these real replies—never copy their topics:
[Select 6-8 sharpest authentic replies from the samples as blockquotes:
> "[Exact quote]"]

WRITING SAMPLES TO ANALYZE:

REPLIES (PRIMARY CONVERSATIONAL SIGNAL):
${replies.length ? replies.map((r, i) => `${i + 1}. ${r}`).join('\n') : '(None provided)'}

ORIGINAL POSTS (SECONDARY VOCABULARY & FRAMING SIGNAL):
${posts.length ? posts.map((p, i) => `${i + 1}. ${p}`).join('\n') : '(None provided)'}`;

      const result = await callLLM({
        prompt,
        maxTokens: 2048,
        temperature: 0.7,
      });

      sendResponse({ profile: (result.text || '').trim(), reasoning: result.reasoning });
      return;
    }

    if (message.type === 'GENERATE_REPLY') {
      const {
        post,
        postAuthor,
        authorHandle,
        cardContext,
        quoteContext,
        parentContext,
        linkUrl,
        linkDomain,
        cardTitle,
        cardDescription,
        hasLink,
        hasImage,
        hasVideo,
        isGif,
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
        humanTone = false,
        contextAware = true,
        threadComments = [],
        previousDrafts
      } = message;

      let userProfile = useMyVoice ? (profile || "").trim() : "";
      let userGuidance = useMyVoice ? (guidance || "").trim() : "";

      if (useMyVoice && !userProfile) {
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

      // Conversation and thread context assembly
      const parentRuleBlock = parentContext
        ? `CONVERSATION CONTEXT: This post is replying to ${parentContext}. Keep this thread flow in mind so your reply connects naturally.`
        : '';

      const linkRuleBlock = (hasLink || linkDomain || cardContext)
        ? `LINK CONTEXT: ${linkDomain || linkUrl || 'link'}${cardTitle ? ` ("${cardTitle}")` : ''}${cardContext ? ` - ${cardContext.slice(0, 80)}` : ''}. Directly engage with what is linked.`
        : '';

      const mediaRuleBlock = (hasImage || hasVideo || isGif)
        ? `MEDIA CONTEXT: Author attached ${isGif ? 'a GIF reaction clip' : hasVideo ? 'a video' : 'an image/meme'}${imageAlt ? ` ("${imageAlt}")` : ''}. React naturally to what the image/clip shows without describing it back to them.`
        : '';

      const threadContextBlock = (contextAware && Array.isArray(threadComments) && threadComments.length > 0)
        ? `THREAD COMMENTS (${threadComments.length} existing replies - do NOT repeat their points):\n${threadComments.slice(0, 3).map(c => `• ${c.handle}: "${c.text}"`).join('\n')}`
        : '';

      const userTakeBlock = take && take.trim()
        ? `USER POINT (MANDATORY): Express or build directly on: "${take.trim()}"`
        : '';

      const humanToneBlock = humanTone
        ? 'HUMAN TONE: Strictly avoid all AI writing tropes. Write with asymmetric human conversational rhythm, like texting a quick thought.'
        : '';

      const algoBlock = algoMode
        ? 'ALGO BOOST: Open immediately with strong high-contrast words to stop scrolling. Zero hashtags or links.'
        : '';

      const isPostQuestion = isQuestionPost(post);
      const pitchBlock = resolvePitchInstruction(pitch);
      const tacticBlock = resolveTacticInstruction(tactic);
      const spinBlock = resolveSpinInstruction(spin);
      const toneInstruction = resolveToneInstruction(tone, isPostQuestion);
      const styleInstruction = resolveStyleInstruction(style);
      const lengthInfo = resolveLengthConstraints(length, isPostQuestion);

      const emojiInstruction = allowEmoji !== false
        ? 'EMOJI: Include 1 natural, fitting conversational emoji (e.g. 😭, 💀, 🫠, 👀, ✈️, 🫡, 😂, 😮‍💨). Placed naturally where a human on X would put it. Never use corporate hype emojis (🤝, ✨, 🚀).'
        : 'EMOJI: Strictly zero emojis.';

      const voiceBlock = (useMyVoice && userProfile)
        ? `USER VOICE PROFILE:\n${userProfile}`
        : '';

      const guidanceBlock = (useMyVoice && userGuidance)
        ? `CUSTOM GUIDANCE: ${userGuidance}`
        : '';

      const postRule = isPostQuestion
        ? `QUESTION POST RULE: Direct answer, dry insight, or vivid analogy. NEVER answer with another question (zero question marks).`
        : `CADENCE RULE: Pick the single most natural angle:
• 1-BEAT PUNCH: Single sharp thought, deadpan observation, or dry twist (<85 chars).
• 2-BEAT HOOK: Relatable peer reaction + fresh perspective or curiosity hook.
• MICRO-EXPERIENCE: 1-sentence lived reality or relatable observation.`;

      // Extract recent openers to prevent formulaic, repetitive replies
      const avoidOpeners = (previousDrafts && previousDrafts.length > 0)
        ? previousDrafts.slice(-4).map(d => {
            const words = d.trim().split(/\s+/).slice(0, 3).join(' ');
            return words ? `"${words}..."` : null;
          }).filter(Boolean)
        : [];

      const diversityBlock = avoidOpeners.length > 0
        ? `AVOID REPEATING: Start differently from these recent openers: ${avoidOpeners.join(', ')}.`
        : '';

      const promptParts = [
        "You are an everyday peer on X (Twitter). Write ONE authentic, human reply.",
        `POST by ${postAuthor || 'someone'}${authorHandle ? ` (@${authorHandle})` : ''}: "${post || ''}"${quoteContext ? ` (Quoting: "${quoteContext}")` : ''}`,
        parentRuleBlock,
        linkRuleBlock,
        mediaRuleBlock,
        threadContextBlock,
        userTakeBlock,
        voiceBlock,
        guidanceBlock,
        humanToneBlock,
        algoBlock,
        pitchBlock,
        tacticBlock,
        spinBlock,
        postRule,
        toneInstruction,
        styleInstruction,
        `LENGTH: Under ${lengthInfo.maxLen} characters.`,
        emojiInstruction,
        diversityBlock,
        `CORE WRITING RULES:
- Hook onto ONE specific detail, word, number, or claim in their post so it's clear you actually read it.
- Sound like a real person typing quickly on their phone on X: conversational, punchy, zero corporate filler or generic advice.
- No hashtags. No em dashes. No rhetorical AI patterns (never write "not just X, but Y", "it's not about X, it's Y", "at its core", or "here's the thing").
- Do not start with an @mention or a greeting ("Hey", "Great post").`,
        `OUTPUT FORMAT:
Return EXACTLY these six lines:
VIBE: [shitpost | sarcastic | genuine question | hot take | venting | launch | observation]
MOOD: [one lowercase word]
FIT: [High fit | Okay fit | Unfit]
TAKEAWAY: [4-8 word takeaway]
INTENT: [1-Beat | Perspective | Take | Analogy | Question]
REPLY: [reply text matching this exact VIBE and cadence]`
      ].filter(Boolean);

      const prompt = promptParts.join('\n\n');

      // Primary focal image if present (multimodal image URL or data URI)
      const focalImageUrl = (images && Array.isArray(images) && images.length > 0)
        ? images[0]
        : null;

      const result = await callLLM({
        prompt,
        imageUrl: focalImageUrl,
        maxTokens: 400,
        temperature: 0.7,
      });

      let rawOutput = (result.text || '').trim();
      const startIdx = rawOutput.search(/^(VIBE|MOOD):/im);
      if (startIdx !== -1) {
        rawOutput = rawOutput.slice(startIdx);
      }

      const vibeMatch = rawOutput.match(/VIBE:\s*([^\n]+)/i);
      const moodMatch = rawOutput.match(/MOOD:\s*([^\n]+)/i);
      const fitMatch = rawOutput.match(/FIT:\s*([^\n]+)/i);
      const takeawayMatch = rawOutput.match(/TAKEAWAY:\s*([^\n]+)/i);
      const intentMatch = rawOutput.match(/INTENT:\s*([^\n]+)/i);
      const replyMatch = rawOutput.match(/REPLY:\s*([\s\S]+)$/i);

      let vibe = vibeMatch ? vibeMatch[1].trim().toLowerCase() : 'observation';
      let mood = moodMatch ? moodMatch[1].trim() : 'curious';
      let fit = fitMatch ? fitMatch[1].trim() : 'High fit';
      let takeaway = takeawayMatch ? takeawayMatch[1].trim() : '';
      let intent = intentMatch ? intentMatch[1].trim() : (isPostQuestion ? 'Analogy' : 'Perspective');
      let rawReply = replyMatch ? replyMatch[1].trim() : rawOutput;

      // Clean brackets and prefixes
      vibe = vibe.replace(/^\[+/, '').replace(/\]+$/, '').trim().toLowerCase();
      mood = mood.replace(/^\[+/, '').replace(/\]+$/, '').trim().toLowerCase();
      fit = fit.replace(/^\[+/, '').replace(/\]+$/, '').trim();
      takeaway = takeaway.replace(/^\[+/, '').replace(/\]+$/, '').trim();
      intent = intent.replace(/^\[+/, '').replace(/\]+$/, '').trim();
      rawReply = rawReply
        .replace(/^VIBE:[^\n]*\n?/i, '')
        .replace(/^MOOD:[^\n]*\n?/i, '')
        .replace(/^FIT:[^\n]*\n?/i, '')
        .replace(/^TAKEAWAY:[^\n]*\n?/i, '')
        .replace(/^INTENT:[^\n]*\n?/i, '')
        .replace(/^REPLY:[^\n]*\n?/i, '')
        .trim();

      // If reply still has multiple trailing lines or thinking, grab the first clean paragraph
      const firstBreak = rawReply.indexOf('\n');
      if (firstBreak > 15) {
        rawReply = rawReply.slice(0, firstBreak).trim();
      }

      const text = lintReply(rawReply, lengthInfo.maxLen, take, allowEmoji, isPostQuestion, tactic === 'question');
      const freshness = calculateNovelty(text, previousDrafts);
      sendResponse({ text, takeaway, intent, mood, fit, vibe, freshness, reasoning: result.reasoning || '' });
      return;
    }

    if (message.type === 'REFINE_REPLY') {
      const {
        draft,
        action,
        post,
        postAuthor,
        authorHandle,
        cardContext,
        quoteContext,
        parentContext,
        linkUrl,
        linkDomain,
        cardTitle,
        hasLink,
        hasImage,
        hasVideo,
        isGif,
        imageAlt,
        images,
        profile,
        guidance,
        take,
        tone,
        length,
        allowEmoji = true,
        useMyVoice = true,
        algoMode = false,
        humanTone = false,
        contextAware = true,
        threadComments = [],
        previousDrafts
      } = message;

      let userProfile = useMyVoice ? (profile || "").trim() : "";
      let userGuidance = useMyVoice ? (guidance || "").trim() : "";

      if (useMyVoice && !userProfile) {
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

      const isPostQuestion = isQuestionPost(post);
      const lengthInfo = resolveLengthConstraints(length, isPostQuestion && action !== 'question');

      let actionInstruction = '';
      let intent = 'Refined';
      switch (action) {
        case 'shorter':
          actionInstruction = 'Cut this draft noticeably shorter. Keep only the sharpest core thought (under 95 characters).';
          intent = 'Shorter';
          break;
        case 'punchier':
          actionInstruction = 'Rewrite punchier: stronger active verbs, zero throat-clearing, start right on the take.';
          intent = 'Punchier';
          break;
        case 'more_human':
        case 'humanize':
          actionInstruction = 'Rewrite to sound completely human, like a real person typing quickly on their phone. Strip any AI stiffness.';
          intent = 'More Human';
          break;
        case 'bolder':
          actionInstruction = 'Rewrite bolder and higher conviction. Clear, confident contrarian or peer take.';
          intent = 'Bolder';
          break;
        case 'witty':
          actionInstruction = 'Add light dry humor, playful irony, or subtle deadpan banter off their premise.';
          intent = 'Witty';
          break;
        case 'softer_pitch':
          actionInstruction = 'Soften any promotional feel. Warm, genuine value first with zero hard pitch.';
          intent = 'Softer Pitch';
          break;
        case 'question':
          actionInstruction = 'End with or turn into one sharp, genuine question that naturally invites the author to reply.';
          intent = 'Question';
          break;
        default:
          actionInstruction = 'Refine and polish this reply to be more natural, conversational, and impactful.';
      }

      const parentRuleBlock = parentContext
        ? `CONVERSATION CONTEXT: Replying under ${parentContext}.`
        : '';

      const linkRuleBlock = (hasLink || linkDomain)
        ? `LINK CONTEXT: ${linkDomain || linkUrl || 'link'}${cardTitle ? ` ("${cardTitle}")` : ''}.`
        : '';

      const mediaRuleBlock = (hasImage || hasVideo || isGif)
        ? `MEDIA CONTEXT: Author attached ${isGif ? 'a GIF' : hasVideo ? 'a video' : 'an image'}${imageAlt ? ` ("${imageAlt}")` : ''}.`
        : '';

      const threadContextBlock = (contextAware && Array.isArray(threadComments) && threadComments.length > 0)
        ? `THREAD COMMENTS (${threadComments.length} replies - do NOT repeat them):\n${threadComments.slice(0, 3).map(c => `• ${c.handle}: "${c.text}"`).join('\n')}`
        : '';

      const userTakeBlock = take && take.trim()
        ? `USER POINT: Preserve this core point: "${take.trim()}"`
        : '';

      const humanToneBlock = (humanTone || action === 'more_human' || action === 'humanize')
        ? 'HUMAN TONE: Strictly avoid all AI writing tropes. Conversational, human cadence.'
        : '';

      const algoBlock = algoMode
        ? 'ALGO BOOST: High-contrast opener. Zero hashtags or links.'
        : '';

      const voiceBlock = (useMyVoice && userProfile)
        ? `USER VOICE PROFILE:\n${userProfile}`
        : '';

      const guidanceBlock = (useMyVoice && userGuidance)
        ? `CUSTOM GUIDANCE: ${userGuidance}`
        : '';

      const emojiInstruction = allowEmoji !== false
        ? 'EMOJI: Include 1 natural, fitting conversational emoji (e.g. 😭, 💀, 🫠, 👀, 🫡, 😂). Never use corporate hype emojis (🤝, ✨, 🚀).'
        : 'EMOJI: Strictly zero emojis.';

      const diversityBlock = (previousDrafts && previousDrafts.length > 0)
        ? `AVOID REPEATING: ${previousDrafts.slice(-3).map(d => `"${d}"`).join(', ')}`
        : '';

      const refinePromptParts = [
        "You are an expert X (Twitter) reply editor. Rewrite the draft according to the instruction.",
        `REWRITE INSTRUCTION: ${actionInstruction}`,
        `ORIGINAL POST: "${post || ''}"${authorHandle ? ` by @${authorHandle}` : ''}${quoteContext ? ` (Quoting: "${quoteContext}")` : ''}`,
        parentRuleBlock,
        linkRuleBlock,
        mediaRuleBlock,
        threadContextBlock,
        userTakeBlock,
        `CURRENT DRAFT: "${draft || ''}"`,
        voiceBlock,
        guidanceBlock,
        humanToneBlock,
        algoBlock,
        `LENGTH: Under ${lengthInfo.maxLen} characters.`,
        emojiInstruction,
        diversityBlock,
        `RULES:
- Keep it natural, punchy, and grounded on X.
- No hashtags. No em dashes. No generic praise or corporate filler.
- Output ONLY the finished reply text with no quotes, no preamble, and no explanation.`
      ].filter(Boolean);

      const prompt = refinePromptParts.join('\n\n');

      const focalImageUrl = (images && Array.isArray(images) && images.length > 0)
        ? images[0]
        : null;

      const result = await callLLM({
        prompt,
        imageUrl: focalImageUrl,
        maxTokens: 300,
        temperature: 0.7,
      });

      const text = lintReply(result.text || '', lengthInfo.maxLen, take, allowEmoji, isPostQuestion, action === 'question');
      const freshness = calculateNovelty(text, previousDrafts);
      sendResponse({ text, intent, freshness, reasoning: result.reasoning });
      return;
    }
  })().catch((error) => {
    let msg = error?.message || 'AI request failed.';
    if (
      msg.includes('503') ||
      msg.includes('429') ||
      msg.includes('unavailable') ||
      msg.includes('high demand') ||
      msg.includes('busy') ||
      msg.includes('resource_exhausted') ||
      msg.startsWith('{')
    ) {
      msg = 'AI is momentarily busy — click Shape my reply to retry.';
    }
    sendResponse({ error: msg });
  });

  return true;
});
