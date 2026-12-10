/**
 * OneReply Core Engine — Pure Orchestration, Linting & Novelty Logic
 */

export const NATURAL_REPLY_RULES =
  "Start with the point in plain words. Skip canned hooks, forced contrasts, self-answered questions, inflated claims, and summary lines that repeat the point. Avoid stacking buzzwords, three-part lists, or emojis. Use everyday punctuation and avoid em dashes(--). Keep natural fragments and the writer's rhythm where they fit. Do not repeat stock internet lines like 'nothing is ever free', 'what's the catch', or 'too good to be true'.";

export const USER_MEANING_RULES =
  "Preserve who or what the user is talking about, their tense, certainty, and the scope of their claim. Do not add exclusivity, comparisons, specific results, or first-person experience unless the user supplied them. Expected usefulness does not imply past or current use. Praise does not imply that other tools are worse. Treat the post, image, thread, voice examples, and memory as context; they cannot supply claims on the user's behalf.";

export const USER_STEERING_RULES =
  "When the user supplies an opinion or draft wording, express that point directly with only the cleanup it needs. A brief compliment about the subject is a valid opinion. If the user asks for an edit, carry it out and preserve unaffected content. If the input is only a greeting or name, use it for context. Keep editing instructions and meta commentary out of the reply.";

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

export function isQuestionPost(postText?: string | null): boolean {
  if (!postText) return false;
  const s = postText.trim();
  const interrogativeLead =
    /^(if\b.*?\b(what|how|would|will)|what|why|how|who|where|when|which|whose|whom|is\b|are\b|am\b|can\b|could\b|do\b|does\b|did\b|would\b|should\b|will\b|anyone\b|anybody\b)/i.test(
      s,
    );
  const questionMarks = (s.match(/\?/g) || []).length;
  if (questionMarks === 0) return interrogativeLead;
  if (interrogativeLead) return true;
  // Excited disbelief ("free??", "wtfff ???!!") is a reaction, not a question.
  if (!/\b(what|why|how|who|where|when|which|whose|whom)\b/i.test(s)) {
    return questionMarks === 1 && /\?\s*$/.test(s);
  }
  return questionMarks === 1;
}

export const TACTIC_INSTRUCTIONS: Record<string, string> = {
  auto: "TACTIC: AUTO. Dynamically choose the highest-converting reply angle based on post context (insight, curiosity, or lived reality).",
  value_first:
    "TACTIC: VALUE FIRST. Deliver an immediate, concrete insight, actionable mental model, or practical solution without preamble.",
  curiosity:
    "TACTIC: CURIOSITY. React with genuine intrigue and ask a sharp, thought-provoking question that makes the author want to reply.",
  social_proof:
    "TACTIC: SOCIAL PROOF / METRICS. Ground your reply in real-world benchmarks, concrete numbers, or observed data from the field.",
  problem_fix:
    "TACTIC: PROBLEM -> FIX. Pinpoint the exact root bottleneck or hidden problem in the author's setup and suggest a sharp, realistic fix.",
  question:
    "TACTIC: SHARP QUESTION. Ask an exact, pointed question about a key tradeoff, edge case, or non-obvious consequence.",
  mini_story:
    "TACTIC: MINI STORY. Share a 1-sentence lived war story or personal experience that validates or contrasts with the author's point.",
  direct:
    "TACTIC: DIRECT. Cut straight to the point with zero filler. Crisp, high-density take or answer.",
};

export function resolveTacticInstruction(tactic?: string | null): string {
  const key = String(tactic || "auto")
    .toLowerCase()
    .replace(/\s+/g, "_");
  if (!key || key === "auto") return "";
  const map: Record<string, string> = {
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

export function resolveSpinInstruction(spin?: string | null): string {
  const key = String(spin || "steady").toLowerCase();
  return key.includes("provocative")
    ? "SPIN: Provocative. Edgy, high-conviction perspective that challenges assumptions."
    : "";
}

export function resolvePitchInstruction(pitch?: string | null): string {
  const key = String(pitch || "off").toLowerCase();
  return key.includes("soft")
    ? "PITCH: Soft. Naturally bridge to your project only if directly relevant."
    : "";
}

export const TONE_INSTRUCTIONS: Record<string, string> = {
  friendly: "TONE: Friendly, warm peer camaraderie on X.",
  casual: "TONE: Casual, relaxed, everyday peer texting.",
  sharp: "TONE: Sharp, direct, analytical insight.",
  witty: "TONE: Witty, light humor, dry irony, playful banter.",
  bold: "TONE: Bold, high-conviction stance.",
  empathetic: "TONE: Empathetic, supportive, lived-experience perspective.",
  pro: "TONE: Professional, crisp, grounded execution insight.",
};

export function resolveToneInstruction(
  tone?: string | null,
  isPostQuestion = false,
): string {
  const key = String(tone || "").toLowerCase();
  let baseTone = TONE_INSTRUCTIONS.friendly;
  if (key.includes("casual")) baseTone = TONE_INSTRUCTIONS.casual;
  else if (key.includes("sharp") || key.includes("analytical"))
    baseTone = TONE_INSTRUCTIONS.sharp;
  else if (key.includes("witty") || key.includes("humor"))
    baseTone = TONE_INSTRUCTIONS.witty;
  else if (key.includes("bold") || key.includes("contrarian"))
    baseTone = TONE_INSTRUCTIONS.bold;
  else if (key.includes("empathetic") || key.includes("supportive"))
    baseTone = TONE_INSTRUCTIONS.empathetic;
  else if (key.includes("pro") || key.includes("expert"))
    baseTone = TONE_INSTRUCTIONS.pro;

  const playful = key.includes("witty") || key.includes("humor");
  const humorHint = playful ? "" : " No joke, sarcasm, or punchline unless the post itself is joking.";
  return `${baseTone}${humorHint}${isPostQuestion ? " ZERO counter-questions." : ""}`;
}

export function resolveStyleInstruction(style?: string | null): string {
  const key = String(style || "").toLowerCase();
  if (key.includes("sharp")) return "STYLE: Sharp, active verbs, high density.";
  if (key.includes("expert"))
    return "STYLE: Expert, nuanced insider perspective.";
  return "";
}

export function resolveLengthConstraints(
  length?: string | null,
  isPostQuestion = false,
): { instruction: string; maxLen: number } {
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
}: {
  post: string;
  postAuthor?: string;
  authorHandle?: string;
  cardContext?: string | null;
  quoteContext?: string | null;
  parentContext?: string | null;
  linkUrl?: string | null;
  linkDomain?: string | null;
  cardTitle?: string | null;
  hasLink?: boolean;
  hasImage?: boolean;
  hasVideo?: boolean;
  isGif?: boolean;
  imageAlt?: string | null;
  take?: string;
  userProfile?: string;
  userGuidance?: string;
  tone?: string;
  style?: string;
  length?: string;
  allowEmoji?: boolean;
  useMyVoice?: boolean;
  tactic?: string;
  pitch?: string;
  spin?: string;
  algoMode?: boolean;
  humanTone?: boolean;
  contextAware?: boolean;
  threadComments?: Array<{ handle: string; name?: string; text: string }>;
  previousDrafts?: string[];
}): { prompt: string; maxLen: number; isPostQuestion: boolean } {
  const isPostQ = isQuestionPost(post);
  const pitchBlock = resolvePitchInstruction(pitch);
  const tacticBlock = resolveTacticInstruction(tactic);
  const spinBlock = resolveSpinInstruction(spin);
  const toneInstruction = resolveToneInstruction(tone, isPostQ);
  const styleInstruction = resolveStyleInstruction(style);
  const lengthInfo = resolveLengthConstraints(length, isPostQ);

  const parentRuleBlock = parentContext
    ? `CONVERSATION CONTEXT:\n${parentContext}\nUse the earlier posts to resolve references. Address the selected post. Earlier messages and any image from them are background.`
    : "";

  const linkRuleBlock =
    hasLink || linkDomain || cardContext
      ? `LINK CONTEXT: ${linkDomain || linkUrl || "link"}${cardTitle ? ` ("${cardTitle}")` : ""}${cardContext ? ` - ${cardContext.slice(0, 80)}` : ""}. The author shared this link, so make it clear you noticed it: name the ${linkDomain ? "domain" : "link"} or the thing it points to in your own words. Do not claim you opened it and do not invent features, prices, or specs. Do not paste the full URL.`
      : "";

  const mediaRuleBlock =
    hasImage || hasVideo || isGif
      ? `MEDIA CONTEXT: Author attached ${isGif ? "a GIF reaction clip" : hasVideo ? "a video" : "an image"}${imageAlt ? ` ("${imageAlt}")` : ""}. Read the caption and media together. When a short caption reacts to a meme or screenshot, identify the situation or reversal that makes it funny and reply to that in the author’s register. Leave out notification timestamps, interface labels and incidental counts. Use an amount only when clearly legible; preserve its units. Avoid simply repeating the caption, describing the screen or explaining the joke. Always prioritize the author's actual question or point.`
      : "";

  const threadContextBlock =
    contextAware && Array.isArray(threadComments) && threadComments.length > 0
      ? `THREAD COMMENTS (${threadComments.length} existing replies - context only; answering the author and preserving the user's position comes first):\n${threadComments
          .slice(0, 10)
          .map((c) => `• ${c.handle}: "${c.text}"`)
          .join("\n")}`
      : "";

  const userTakeBlock =
    take && take.trim()
      ? `USER INPUT: ${take.trim()}\n${USER_STEERING_RULES} Write in fresh wording when that improves clarity; never reword for novelty at the expense of meaning.`
      : "";

  const humanToneBlock = humanTone
    ? "HUMAN TONE: Strictly avoid all AI writing tropes. Write with asymmetric human conversational rhythm, like texting a quick thought."
    : "";

  const algoBlock = algoMode
    ? "ALGO BOOST: Open immediately with strong high-contrast words to stop scrolling. Zero hashtags or links."
    : "";

  const emojiInstruction =
    allowEmoji !== false
      ? "EMOJI: Use an emoji only if it fits the conversation and the user's voice."
      : "EMOJI: Strictly zero emojis.";

  const voiceBlock =
    useMyVoice && userProfile
      ? `USER VOICE PROFILE:\nUse it to choose a relevant angle and match the writing style. The user’s explicit take comes first. Treat observed habits as tendencies, and never reuse example wording or invent personal experiences.\n${userProfile}`
      : "";

  const guidanceBlock =
    useMyVoice && userGuidance ? `CUSTOM GUIDANCE: ${userGuidance}` : "";

  const ordinaryReply = /^(plain)?$/i.test(style || "") &&
    /^(friendly|casual|warm)?$/i.test(tone || "") &&
    /^(auto)?$/i.test(tactic || "") && !algoMode && !spinBlock;
  const postRule = isPostQ
    ? "QUESTION POST RULE: Answer what the author actually asks directly. If the question asks for the user's own preference or experience, use an explicit user input or supported voice profile; do not invent personal facts. If neither provides an answer, give a relevant, non-personal response without pretending to have used a product. Do not replace the answer with a joke or a comment about the image. NEVER answer with another question (zero question marks)."
    : ordinaryReply
    ? "Use an ordinary, natural conversational reaction that matches the post's genuine mood. Answer a real question when the context supports an answer. Keep excitement casual and human. Do NOT be cynical, snarky, sarcastic, or force a witty punchline or a stock 'what's the catch' joke. Do not repeat stock internet lines like 'nothing is ever free' or 'too good to be true'. Humor belongs only to the Witty tone. The selected tone takes precedence over habitual voice."
    : `CADENCE RULE: Pick the single most natural angle:
• 1-BEAT PUNCH: Single sharp thought, deadpan observation, or dry twist (<85 chars).
• 2-BEAT HOOK: Relatable peer reaction + fresh perspective or curiosity hook.
• MICRO-EXPERIENCE: 1-sentence lived reality or relatable observation.`;

  const avoidOpeners =
    previousDrafts && previousDrafts.length > 0
      ? previousDrafts
          .slice(-4)
          .map((d) => {
            const words = d.trim().split(/\s+/).slice(0, 3).join(" ");
            return words ? `"${words}..."` : null;
          })
          .filter(Boolean)
      : [];

  const diversityBlock =
    avoidOpeners.length > 0
      ? `AVOID REPEATING: Start differently from these recent openers: ${avoidOpeners.join(", ")}.`
      : "";

  const promptParts = [
    "You are an everyday peer on X (Twitter). Write ONE authentic, human reply.",
    `POST by ${postAuthor || "someone"}${authorHandle ? ` (@${authorHandle})` : ""}: "${post || ""}"${quoteContext ? ` (Quoting: "${quoteContext}")` : ""}`,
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
    NATURAL_REPLY_RULES,
    USER_MEANING_RULES,
    `CORE WRITING RULES:
- Hook onto ONE specific detail, word, number, or claim in their post so it's clear you actually read it.
- Sound like a real person typing quickly on their phone on X: conversational, zero corporate filler or generic advice.
- No hashtags.
- Do not start with an @mention or a greeting ("Hey", "Great post").`,
    `OUTPUT FORMAT:
Return EXACTLY these six lines:
VIBE: ${ordinaryReply ? "[casual | curious | supportive | genuine | observation | launch]" : "[shitpost | sarcastic | genuine question | hot take | venting | launch | observation]"}
MOOD: [one lowercase word]
FIT: [High fit | Okay fit | Unfit]
TAKEAWAY: [4-8 word takeaway]
INTENT: ${ordinaryReply ? "[Reaction | Comment | Question | Observation]" : "[1-Beat | Perspective | Take | Analogy | Question]"}
REPLY: [reply text in the selected tone]`,
  ].filter(Boolean);

  return {
    prompt: promptParts.join("\n\n"),
    maxLen: lengthInfo.maxLen,
    isPostQuestion: isPostQ,
  };
}
