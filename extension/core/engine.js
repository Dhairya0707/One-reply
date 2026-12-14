/**
 * OneReply Core Engine — Pure Orchestration, Linting & Novelty Logic
 * Shared between Chrome Extension and Cloudflare Workers Backend
 */

export const STATEMENT_ANGLES = [
  "ANGLE 1 (The Underlying Irony / System Paradox): Focus on the funny, frustrating, or unexpected irony between common expectations and real-world reality.",
  "ANGLE 2 (The Downstream Human / Lived Reality): Focus on the day-to-day human experience, personal trade-offs, burnout, or the relatable lived friction.",
  "ANGLE 3 (The Overlooked Root Cause / Institutional Gap): Focus on the gap between legacy rules, institutions, or habits vs the new environment.",
  "ANGLE 4 (The Second-Order Future / What Next): Focus on where this leads next. If this trend continues, what does the future look like in 2–3 years?",
];

export const QUESTION_ANGLES = [
  "ANGLE 1 (The Vivid Analogy): Connect the question to an intuitive, memorable real-world comparison or metaphor that clarifies it instantly. Zero counter-questions.",
  "ANGLE 2 (The Paradigm Shift / First Principles): Reframe the premise from first principles. Address the deeper reality behind the question. Zero counter-questions.",
  "ANGLE 3 (The Down-to-Earth Pragmatic Reality Check): Give a grounded, no-nonsense take on practical constraints and execution. Zero counter-questions.",
  "ANGLE 4 (The Contrarian Angle): Challenge the consensus assumption behind the question with an unexpected, thoughtful perspective. Zero counter-questions.",
];

export function isQuestionPost(postText) {
  if (!postText) return false;
  const s = postText.trim();
  const interrogativeLead = /^(if\b.*?\b(what|how|would|will)|what|why|how|who|where|when|which|whose|whom|is\b|are\b|am\b|can\b|could\b|do\b|does\b|did\b|would\b|should\b|will\b|anyone\b|anybody\b)/i.test(s);
  const questionMarks = (s.match(/\?/g) || []).length;
  if (questionMarks === 0) return interrogativeLead;
  if (interrogativeLead) return true;
  // Excited disbelief ("free??", "wtfff ???!!") is a reaction, not a question.
  if (!/\b(what|why|how|who|where|when|which|whose|whom)\b/i.test(s)) {
    return questionMarks === 1 && /\?\s*$/.test(s);
  }
  return questionMarks === 1;
}

export const TACTIC_INSTRUCTIONS = {
  auto: "TACTIC: AUTO. Dynamically choose the highest-converting reply angle based on post context (insight, curiosity, or lived reality).",
  value_first: "TACTIC: VALUE FIRST. Deliver an immediate, concrete insight, actionable mental model, or practical solution without preamble.",
  curiosity: "TACTIC: CURIOSITY. React with genuine intrigue and ask a sharp, thought-provoking question that makes the author want to reply.",
  social_proof: "TACTIC: SOCIAL PROOF / METRICS. Ground your reply in real-world benchmarks, concrete numbers, or observed data from the field.",
  problem_fix: "TACTIC: PROBLEM -> FIX. Pinpoint the exact root bottleneck or hidden problem in the author's setup and suggest a sharp, realistic fix.",
  question: "TACTIC: SHARP QUESTION. Ask an exact, pointed question about a key tradeoff, edge case, or non-obvious consequence.",
  mini_story: "TACTIC: MINI STORY. Share a 1-sentence lived war story or personal experience that validates or contrasts with the author's point.",
  direct: "TACTIC: DIRECT. Cut straight to the point with zero filler. Crisp, high-density take or answer.",
};

export function resolveTacticInstruction(tactic) {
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

export function resolveSpinInstruction(spin) {
  const key = String(spin || "steady").toLowerCase();
  return key.includes("provocative")
    ? "SPIN: Provocative. Edgy, high-conviction perspective that challenges assumptions."
    : "";
}

export function resolvePitchInstruction(pitch) {
  const key = String(pitch || "off").toLowerCase();
  return key.includes("soft")
    ? "PITCH: Soft. Naturally bridge to your project only if directly relevant."
    : "";
}

export const TONE_INSTRUCTIONS = {
  friendly: "TONE: Friendly, warm peer camaraderie on X.",
  casual: "TONE: Casual, relaxed, everyday peer texting.",
  sharp: "TONE: Sharp, direct, analytical insight.",
  witty: "TONE: Witty, light humor, dry irony, playful banter.",
  bold: "TONE: Bold, high-conviction stance.",
  empathetic: "TONE: Empathetic, supportive, lived-experience perspective.",
  pro: "TONE: Professional, crisp, grounded execution insight.",
};

export function resolveToneInstruction(tone, isPostQuestion = false) {
  const key = String(tone || "").toLowerCase();
  let baseTone = TONE_INSTRUCTIONS.friendly;
  if (key.includes("casual")) baseTone = TONE_INSTRUCTIONS.casual;
  else if (key.includes("sharp") || key.includes("analytical")) baseTone = TONE_INSTRUCTIONS.sharp;
  else if (key.includes("witty") || key.includes("humor")) baseTone = TONE_INSTRUCTIONS.witty;
  else if (key.includes("bold") || key.includes("contrarian")) baseTone = TONE_INSTRUCTIONS.bold;
  else if (key.includes("empathetic") || key.includes("supportive")) baseTone = TONE_INSTRUCTIONS.empathetic;
  else if (key.includes("pro") || key.includes("expert")) baseTone = TONE_INSTRUCTIONS.pro;

  const playful = key.includes("witty") || key.includes("humor");
  const humorHint = playful ? "" : " No joke, sarcasm, or punchline unless the post itself is joking.";
  return `${baseTone}${humorHint}${isPostQuestion ? " ZERO counter-questions." : ""}`;
}

export function resolveStyleInstruction(style) {
  const key = String(style || "").toLowerCase();
  if (key.includes("sharp")) return "STYLE: Sharp, active verbs, high density.";
  if (key.includes("expert")) return "STYLE: Expert, nuanced insider perspective.";
  return "";
}

export function resolveLengthConstraints(length, isPostQuestion = false) {
  const key = String(length || "").toLowerCase();
  if (key.includes("short")) {
    return {
      instruction: isPostQuestion
        ? "LENGTH: SHORT (~90–140 characters, ~14–22 words). 1 crisp, punchy direct take or vivid analogy answering their question. NEVER ask another question. DO NOT exceed 140 characters."
        : "LENGTH: SHORT (~110–155 characters, ~18–26 words). Exactly 2 natural conversational sentences: 1 relatable peer reaction + 1 engaging question or sharp reflection. DO NOT exceed 160 characters.",
      maxLen: isPostQuestion ? 140 : 160,
    };
  }
  if (key.includes("full") || key.includes("long")) {
    return {
      instruction: isPostQuestion
        ? "LENGTH: FULL (~200–260 characters, ~32–42 words). Complete, thoughtful perspective or mental model answering their question with reasoning. NEVER ask another question. DO NOT exceed 260 characters."
        : "LENGTH: FULL (~210–265 characters, ~32–44 words). Complete, thoughtful perspective with lived nuance, specific reference to the post, and a concluding thought. DO NOT exceed 270 characters.",
      maxLen: isPostQuestion ? 260 : 270,
    };
  }
  return {
    instruction: isPostQuestion
      ? "LENGTH: MEDIUM (~140–190 characters, ~22–30 words). 1 insightful perspective or analogy answering their question + 1 grounded observation. NEVER ask another question. DO NOT exceed 190 characters."
      : "LENGTH: MEDIUM (~150–210 characters, ~24–34 words). 2–3 flowing conversational sentences: 1 relatable peer reaction + 1 grounded observation or engaging question. DO NOT exceed 215 characters.",
    maxLen: isPostQuestion ? 190 : 215,
  };
}

export function lintReply(
  rawText,
  maxLen = 280,
  userTake = "",
  allowEmoji = true,
  isPostQuestion = false,
  allowQuestion = false,
) {
  if (!rawText) return "";
  let text = rawText.trim();

  // 1. Strip markdown fences or blocks
  text = text.replace(/^```[a-z]*\r?\n?/i, "").replace(/\r?\n?```$/i, "").trim();

  // 2. Aggressively strip surrounding quotation marks or square brackets repeatedly
  let prev;
  do {
    prev = text;
    text = text.trim();
    if (
      (text.startsWith('"') && text.endsWith('"')) ||
      (text.startsWith("'") && text.endsWith("'")) ||
      (text.startsWith("“") && text.endsWith("”")) ||
      (text.startsWith("‘") && text.endsWith("’")) ||
      (text.startsWith("[") && text.endsWith("]"))
    ) {
      text = text.slice(1, -1).trim();
    }
    text = text.replace(/^\[+/, "").replace(/\]+$/, "").trim();
  } while (text !== prev);

  // 3. Deterministic Em Dash and En Dash elimination (Anti-AI Law)
  text = text.replace(/\s*[—–]\s*/g, ", ");
  text = text.replace(/\s*--\s*/g, ", ");

  // 4. Staging Formulas & AI Rhetorical Formulas Purge
  text = text
    .replace(/\b(it'?s\s+)?not\s+just\s+about\s+([^,]+),\s*(it'?s\s+(also\s+)?about\s+)?/gi, "$2 and ")
    .replace(/\b(it'?s\s+)?not\s+just\s+([^,]+),\s*(it'?s\s+(also\s+)?)/gi, "$2 and ")
    .replace(/^at\s+its\s+core,\s*/i, "")
    .replace(/^here'?s\s+the\s+thing[:,\s]*/i, "")
    .replace(/^let\s+that\s+sink\s+in[:,\s]*/i, "")
    .replace(/^in\s+a\s+world\s+where\s*/i, "")
    .replace(/^the\s+reality\s+is[:,\s]*/i, "")
    .replace(/^it'?s\s+almost\s+as\s+if\s*/i, "");

  // 4b. Emoji handling
  const safeTake = String(userTake || "");
  if (allowEmoji === false) {
    // Strip all pictographic emojis
    text = text.replace(/\p{Extended_Pictographic}/gu, "");
  } else {
    // Strip only AI-default hype emojis (✨, 🚀, 🤝) unless present in userTake
    const allowedHype = new Set(safeTake.match(/[✨🚀🤝]/gu) || []);
    for (const emoji of ["✨", "🚀", "🤝"]) {
      if (!allowedHype.has(emoji)) {
        text = text.replaceAll(emoji, "");
      }
    }
  }

  // 5. Strip hollow praise openers
  text = text.replace(/^(great post|incredible insights?|love this|so sleek!?)[!,.]*\s*/i, "");

  // 5b. Deterministic AI Tell & Buzzword Eradication
  text = text
    .replace(/\b(delve|tapestry|testament to|pivotal moment|evolving landscape|game-changer|beacon of|multifaceted|fosters|underscores)\b/gi, "")
    .replace(/\bserves as a\b/gi, "is a")
    .replace(/\bstands as a\b/gi, "is a")
    .replace(/\bserves as\b/gi, "is")
    .replace(/\bstands as\b/gi, "is")
    .replace(/\bboasts\b/gi, "has")
    .replace(/\bfeatures\b/gi, "has");

  // 5c. Strip forced skeptical punchlines and stock internet clichés
  const forcedClosers = [
    /\s*(?:and|but|so)?\s*(?:what'?s|where'?s|what is|where is) the catch\b[^.?!]*(?:[.?!]+)?\s*$/i,
    /\s*(?:and|but|so)?\s*nothing is ever free(?: on the internet)?\b[^.?!]*(?:[.?!]+)?\s*$/i,
    /\s*(?:but|and|so)?\s*(?:it|this) sounds? too good to be true\b[^.?!]*(?:[.?!]+)?\s*$/i,
  ];
  for (const closer of forcedClosers) {
    const trimmed = text.replace(closer, "").trim();
    if (trimmed !== text && trimmed.length >= 20) text = trimmed;
  }

  // 6. Safeguard for Question Posts: Never end with or deflect with a counter-question unless explicitly requested
  if (isPostQuestion && !allowQuestion && text.includes("?")) {
    let cleaned = text.replace(
      /\s*\b(?:what|why|how|who|where|when|which|is it|is that|can|could|do you|would|anyone|are we|right|tell me)\b[^?]*\?\s*$/i,
      "",
    ).trim();

    if (cleaned.endsWith("?")) {
      const lastPunct = Math.max(cleaned.lastIndexOf("."), cleaned.lastIndexOf("!"));
      if (lastPunct > 20) {
        cleaned = cleaned.slice(0, lastPunct + 1).trim();
      } else {
        cleaned = cleaned.replace(/\?+$/, "");
      }
    }

    if (cleaned.length >= 20) {
      text = cleaned;
    } else {
      text = text.replace(/\?+$/, "");
    }
  }

  // 7. Normalize whitespace and clean up double punctuation
  text = text.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  text = text.replace(/,\s*,/g, ",").replace(/,\s*\./g, ".").replace(/\.\s*\./g, ".");

  // 8. Clamp to character limit at sentence or word boundary if over limit
  if (text.length > maxLen) {
    const sentenceSlice = text.slice(0, maxLen);
    const lastPeriod = Math.max(
      sentenceSlice.lastIndexOf("."),
      sentenceSlice.lastIndexOf("?"),
      sentenceSlice.lastIndexOf("!"),
    );
    if (lastPeriod > Math.floor(maxLen * 0.55)) {
      text = sentenceSlice.slice(0, lastPeriod + 1).trim();
    } else {
      const lastSpace = sentenceSlice.lastIndexOf(" ");
      if (lastSpace > Math.floor(maxLen * 0.4)) {
        text = sentenceSlice.slice(0, lastSpace).trim();
      } else {
        text = sentenceSlice.trim();
      }
    }
  }

  // 9. Final bracket & quote clean
  text = text.replace(/^\[+/, "").replace(/\]+$/, "").trim();
  return text;
}

export function calculateNovelty(newText, prevDrafts) {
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

export function assembleReplyPrompt({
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
  videoDurationSec = null,
  videoTranscript = null,
  imageCount = 0,
  imageAlt,
  take,
  userProfile,
  userGuidance,
  tone,
  style,
  length,
  allowEmoji = true,
  useMyVoice = true,
  tactic = "auto",
  pitch = "off",
  spin = "steady",
  algoMode = false,
  humanTone = false,
  contextAware = true,
  threadComments = [],
  previousDrafts = [],
  currentDate,
  postTimestamp = null,
  webContext = "",
}) {
  const isPostQuestion = isQuestionPost(post);
  const pitchBlock = resolvePitchInstruction(pitch);
  const tacticBlock = resolveTacticInstruction(tactic);
  const spinBlock = resolveSpinInstruction(spin);
  const toneInstruction = resolveToneInstruction(tone, isPostQuestion);
  const styleInstruction = resolveStyleInstruction(style);
  const lengthInfo = resolveLengthConstraints(length, isPostQuestion);

  const parentRuleBlock = parentContext
    ? `CONVERSATION CONTEXT: This post is replying to ${parentContext}. Keep this thread flow in mind so your reply connects naturally.`
    : "";

  const linkRuleBlock = hasLink || linkDomain || cardContext
    ? `LINK CONTEXT: ${linkDomain || linkUrl || "link"}${cardTitle ? ` ("${cardTitle}")` : ""}${cardContext ? ` - ${cardContext.slice(0, 80)}` : ""}. The author shared this link, so make it clear you noticed it: name the ${linkDomain ? "domain" : "link"} or the thing it points to in your own words. Do not claim you opened it and do not invent features, prices, or specs. Do not paste the full URL.`
    : "";

  const durationLabel = typeof videoDurationSec === "number" && videoDurationSec > 0
    ? ` (${Math.round(videoDurationSec)}s)`
    : "";
  const mediaDescription = isGif
    ? `a GIF reaction clip${durationLabel}`
    : hasVideo
      ? `a video${durationLabel} (watch the full progression from start to finish including scene cuts, reactions, on-screen text, and audio)`
      : imageCount > 1
        ? `${imageCount} attached images`
        : "an image/meme";
  const transcriptNote = videoTranscript?.trim()
    ? ` VIDEO CAPTIONS/SPEECH: ${JSON.stringify(videoTranscript.trim().slice(0, 600))}.`
    : "";
  const mediaRuleBlock = hasImage || hasVideo || isGif
    ? `MEDIA CONTEXT: Author attached ${mediaDescription}${imageAlt ? ` ("${imageAlt}")` : ""}.${transcriptNote} Read any legible on-screen text (including Hinglish/slang) together with the full action/reveal, and play along with the joke or premise instead of reacting only to background props or the opening frame.`
    : "";

  const threadContextBlock = contextAware && Array.isArray(threadComments) && threadComments.length > 0
    ? `THREAD COMMENTS (${threadComments.length} existing replies - do NOT repeat their points):\n${threadComments.slice(0, 10).map((c) => `• ${c.handle}: "${c.text}"`).join("\n")}`
    : "";

  const userTakeBlock = take && take.trim()
    ? `USER POINT (MANDATORY): Express or build directly on: "${take.trim()}"`
    : "";

  const humanToneBlock = humanTone
    ? "HUMAN TONE: Strictly avoid all AI writing tropes. Write with asymmetric human conversational rhythm, like texting a quick thought."
    : "";

  const algoBlock = algoMode
    ? "ALGO BOOST: Open immediately with strong high-contrast words to stop scrolling. Zero hashtags or links."
    : "";

  const emojiInstruction = allowEmoji !== false
    ? "EMOJI: Optional. Use one only when it fits the selected tone."
    : "EMOJI: Strictly zero emojis.";

  const voiceBlock = useMyVoice && userProfile
    ? `USER VOICE PROFILE:\n${userProfile}`
    : "";

  const guidanceBlock = useMyVoice && userGuidance
    ? `CUSTOM GUIDANCE: ${userGuidance}`
    : "";

  const ordinaryReply = /^(plain)?$/i.test(style || "") &&
    /^(friendly|casual|warm)?$/i.test(tone || "") &&
    /^(auto)?$/i.test(tactic || "") && !algoMode && !spinBlock;
  const postRule = ordinaryReply
    ? "Use an ordinary, natural conversational reaction that matches the post's genuine mood. Answer a real question when the context supports an answer. Keep excitement casual and human. Do NOT be cynical, snarky, sarcastic, or force a witty punchline or a stock 'what's the catch' joke. Do not repeat stock internet lines like 'nothing is ever free' or 'too good to be true'. When the post or attached clip is already a meme, skit, or joke, match its playful comic energy and play along with the bit instead of making a dry literal observation. Use Witty for a more deliberately playful rewrite. The selected tone takes precedence over the post's mood and habitual voice."
    : isPostQuestion
    ? "QUESTION POST RULE: Direct answer, dry insight, or vivid analogy. NEVER answer with another question (zero question marks)."
    : `CADENCE RULE: Pick the single most natural angle:
• 1-BEAT PUNCH: Single sharp thought, deadpan observation, or dry twist (<85 chars).
• 2-BEAT HOOK: Relatable peer reaction + fresh perspective or curiosity hook.
• MICRO-EXPERIENCE: 1-sentence lived reality or relatable observation.`;

  const avoidOpeners = previousDrafts && previousDrafts.length > 0
    ? previousDrafts
        .slice(-4)
        .map((d) => {
          const words = d.trim().split(/\s+/).slice(0, 3).join(" ");
          return words ? `"${words}..."` : null;
        })
        .filter(Boolean)
    : [];

  const diversityBlock = avoidOpeners.length > 0
    ? `AVOID REPEATING: Start differently from these recent openers: ${avoidOpeners.join(", ")}.`
    : "";

  const resolvedDate = currentDate || new Date().toISOString().slice(0, 10);
  const postDatePart = postTimestamp ? ` | POST DATE: ${String(postTimestamp).slice(0, 10)}` : "";
  const timeContextBlock = `CURRENT DATE: ${resolvedDate}${postDatePart}. If the post references a newly launched product, model, or event not covered in your knowledge or LIVE WEB CONTEXT, stick to what the post itself states rather than inventing specs or fake experience.`;

  const promptParts = [
    "You are an everyday peer on X (Twitter). Write ONE authentic, human reply.",
    timeContextBlock,
    `POST by ${postAuthor || "someone"}${authorHandle ? ` (@${authorHandle})` : ""}: "${post || ""}"${quoteContext ? ` (Quoting: "${quoteContext}")` : ""}`,
    parentRuleBlock,
    linkRuleBlock,
    mediaRuleBlock,
    webContext?.trim() || "",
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
- Sound like a real person typing quickly on their phone on X: conversational, zero corporate filler or generic advice.
- Do not repeat stock internet lines like "nothing is ever free", "what's the catch", or "too good to be true".
- No hashtags. No em dashes. No rhetorical AI patterns (never write "not just X, but Y", "it's not about X, it's Y", "at its core", or "here's the thing").
- Do not start with an @mention or a greeting ("Hey", "Great post").`,
    `OUTPUT FORMAT:
Return EXACTLY these six lines:
VIBE: [shitpost | sarcastic | genuine question | hot take | venting | launch | observation]
MOOD: [one lowercase word]
FIT: [High fit | Okay fit | Unfit]
TAKEAWAY: [4-8 word takeaway]
INTENT: [1-Beat | Perspective | Take | Analogy | Question]
REPLY: [reply text in the selected tone]`,
  ].filter(Boolean);

  return {
    prompt: promptParts.join("\n\n"),
    maxLen: lengthInfo.maxLen,
    isPostQuestion,
  };
}
