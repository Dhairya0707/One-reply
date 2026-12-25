---
name: onereply-orchestration
description: Complete OneReply X (Twitter) reply generation orchestration harness, master prompts, voice profiler, 1-tap refinement prompts, anti-AI guardrails, and deterministic linting/novelty rules. Use when generating, refining, evaluating, or modifying X/Twitter replies using the OneReply pipeline.
---

# OneReply — Reply Generation Orchestration & Anti-AI Harness (`SKILL.md`)

> Single-file consolidated skill capturing every prompt, strategic dial, angle taxonomy, anti-AI guardrail, deterministic linter rule, novelty scorer, and architectural invariant used in OneReply's reply generation pipeline.

**Primary Code & Spec Sources:**
- `extension/core/engine.js` (live prompt assembly, resolvers, `lintReply`, `calculateNovelty`)
- `docs/doc/reply-orchestration-architecture.md` (5-stage single-pass pipeline & quality rubric)
- `docs/doc/onereply-architecture-and-prompts.md` (component contract, toggle gating, voice profiler, refine prompt)
- `docs/doc/human-writing-engine.md` (anti-AI rules, JMR 6 pillars, before/after benchmarks)
- `docs/doc/x-reply-strategy-engine.md` (7 reply archetypes, post categorization, opportunity filter)

---

## 1. Core Pipeline Architecture (Single-Pass Orchestration)

Never run 4 sequential LLM calls (Classify → Strategize → Draft → Critique). Latency kills sidepanel retention.

Use a **single-pass composite orchestration prompt** followed by a **zero-latency deterministic JavaScript linter**:

1. **Stage 1 — Context Ingestion & Normalization:** Extract author name/handle, tweet body, quote context, parent context, link metadata (`linkDomain`, `cardTitle`, `cardContext`), media metadata (`hasImage`, `hasVideo`, `isGif`, `videoDurationSec`, `videoTranscript`, `imageAlt`), and up to 5–10 existing thread comments.
2. **Stage 2 — Strict Toggle Gating (Zero Token Waste):** Omit 100% of prompt text for toggles that are `OFF` (`filter(Boolean)`). Drops payload from ~3,000 tokens to **200–350 tokens** for sub-2.5s latency.
3. **Stage 3 — Unified Strategic Drafting:** Combine classification (`VIBE`), archetype/angle selection, user voice profile, optional user angle (`take`), and anti-AI rules into one call.
4. **Stage 4 — Deterministic Linting (`lintReply`):** Strip markdown fences, quotes/brackets, em/en dashes, AI staging formulas, hype emojis, hollow openers, buzzwords, forced skeptical closers, accidental counter-questions on question posts, and clamp to character limit.
5. **Stage 5 — Novelty Scoring (`calculateNovelty`):** Compute bigram overlap against previous drafts with a `-12` penalty for repeating the first word opener.

---

## 2. Strategic Dials & Instruction Resolvers

### A. Tone (`tone`)
| Value | Prompt Instruction |
| :--- | :--- |
| `friendly` (default) | `TONE: Friendly, warm peer camaraderie on X.` |
| `casual` | `TONE: Casual, relaxed, everyday peer texting.` |
| `sharp` / `analytical` | `TONE: Sharp, direct, analytical insight.` |
| `witty` / `humor` | `TONE: Witty, light humor, dry irony, playful banter.` |
| `bold` / `contrarian` | `TONE: Bold, high-conviction stance.` |
| `empathetic` / `supportive` | `TONE: Empathetic, supportive, lived-experience perspective.` |
| `pro` / `expert` | `TONE: Professional, crisp, grounded execution insight.` |

- **Non-playful guard:** If tone is not `witty`/`humor`, append: `No joke, sarcasm, or punchline unless the post itself is joking.`
- **Question post guard:** If `isQuestionPost(post)` is `true`, append: `ZERO counter-questions.`

### B. Style (`style`)
| Value | Prompt Instruction |
| :--- | :--- |
| `plain` (default) | *(omitted)* |
| `sharp` | `STYLE: Sharp, active verbs, high density.` |
| `expert` | `STYLE: Expert, nuanced insider perspective.` |

### C. Length (`length`)
| Value | Statement Post Limit | Question Post Limit |
| :--- | :--- | :--- |
| `short` | ~110–155 chars, max **160** (2 natural sentences) | ~90–140 chars, max **140** (1 crisp direct take/analogy) |
| `medium` (default) | ~150–210 chars, max **215** (2–3 sentences) | ~140–190 chars, max **190** (1 perspective + 1 observation) |
| `full` / `long` | ~210–265 chars, max **270** | ~200–260 chars, max **260** |

### D. Tactic (`tactic`)
| Key | Instruction |
| :--- | :--- |
| `auto` | *(omitted in lean prompt; dynamically choose highest-converting angle)* |
| `value_first` | `TACTIC: Value first. Concrete insight without preamble.` |
| `curiosity` | `TACTIC: Curiosity. Ask an intriguing, pointed question.` |
| `social_proof` | `TACTIC: Real-world benchmark or field data.` |
| `problem_fix` | `TACTIC: Pinpoint the root bottleneck and suggest a fix.` |
| `question` | `TACTIC: Sharp conversational question.` |
| `mini_story` | `TACTIC: 1-sentence lived experience or war story.` |
| `contrarian` | `TACTIC: Contrarian. Respectful pushback against consensus.` |
| `direct` | `TACTIC: Direct take. High density, zero filler.` |

### E. Spin, Pitch & Signal Toggles
- **`spin: "provocative"`** → `SPIN: Provocative. Edgy, high-conviction perspective that challenges assumptions.` (`steady` omits block)
- **`pitch: "soft"`** → `PITCH: Soft. Naturally bridge to your project only if directly relevant.` (`off` omits block)
- **`allowEmoji`** → `true`: `EMOJI: Optional. Use one only when it fits the selected tone.` | `false`: `EMOJI: Strictly zero emojis.`
- **`humanTone: true`** → `HUMAN TONE: Strictly avoid all AI writing tropes. Write with asymmetric human conversational rhythm, like texting a quick thought.`
- **`algoMode: true`** → `ALGO BOOST: Open immediately with strong high-contrast words to stop scrolling. Zero hashtags or links.`
- **`useMyVoice: true`** → Injects `USER VOICE PROFILE` and `CUSTOM GUIDANCE` (omitted when `false`).
- **`contextAware: true`** → Injects `THREAD COMMENTS (N existing replies - do NOT repeat their points):` (up to 10 items; omitted when `false`).

---

## 3. Question Detection & Angle Taxonomies

### Question Post Detector (`isQuestionPost`)
- Matches interrogative leads: `if...what/how/would/will`, `what`, `why`, `how`, `who`, `where`, `when`, `which`, `whose`, `whom`, `is`, `are`, `am`, `can`, `could`, `do`, `does`, `did`, `would`, `should`, `will`, `anyone`, `anybody`.
- **Excited disbelief filter:** Strings like `"free??"` or `"wtfff ???!!"` with no wh-word and multiple `?` marks are treated as reactions, **not** questions.

### Statement Angles (`STATEMENT_ANGLES`)
1. **The Underlying Irony / System Paradox:** Funny, frustrating, or unexpected irony between expectations and reality.
2. **The Downstream Human / Lived Reality:** Day-to-day human experience, trade-offs, burnout, or relatable friction.
3. **The Overlooked Root Cause / Institutional Gap:** Gap between legacy rules/habits and the new environment.
4. **The Second-Order Future / What Next:** Where this trend leads in 2–3 years.

### Question Angles (`QUESTION_ANGLES`) — Zero Counter-Questions
1. **The Vivid Analogy:** Intuitive, memorable real-world comparison that clarifies instantly.
2. **The Paradigm Shift / First Principles:** Reframe the premise behind the question.
3. **The Down-to-Earth Pragmatic Reality Check:** Grounded, no-nonsense take on practical constraints.
4. **The Contrarian Angle:** Challenge the consensus assumption behind the question.

### 7 Proven Reply Archetypes (Strategic Layer)
1. **Receipt / Mini-Case** (concrete metric or gotcha)
2. **Add a Number / Metric** (specific data point omitted by author)
3. **Personal Experience Bridge** (relatable lived war story)
4. **Respectful Pushback + Reason** (challenge premise/tradeoff, never the author)
5. **Sharp Question** (specific tradeoff question, never `"What are your thoughts?"`)
6. **Missing Item / Diagnosis** (crucial step or root cause left out)
7. **Native Callback Joke** (witty <12-word niche observation)

---

## 4. Master Reply Generation Prompt (`assembleReplyPrompt`)

Blocks marked `// conditional` are included **only** when their toggle/data is active; otherwise omitted via `.filter(Boolean).join("\n\n")`.

```text
You are an everyday peer on X (Twitter). Write ONE authentic, human reply.

CURRENT DATE: ${resolvedDate}${postDatePart}. If the post references a newly launched product, model, or event not covered in your knowledge or LIVE WEB CONTEXT, stick to what the post itself states rather than inventing specs or fake experience.

POST by ${postAuthor || "someone"}${authorHandle ? ` (@${authorHandle})` : ""}: "${post || ""}"${quoteContext ? ` (Quoting: "${quoteContext}")` : ""}

// conditional: parentContext
CONVERSATION CONTEXT: This post is replying to ${parentContext}. Keep this thread flow in mind so your reply connects naturally.

// conditional: hasLink || linkDomain || cardContext
LINK CONTEXT: ${linkDomain || linkUrl || "link"}${cardTitle ? ` ("${cardTitle}")` : ""}${cardContext ? ` - ${cardContext.slice(0, 80)}` : ""}. The author shared this link, so make it clear you noticed it: name the ${linkDomain ? "domain" : "link"} or the thing it points to in your own words. Do not claim you opened it and do not invent features, prices, or specs. Do not paste the full URL.

// conditional: hasImage || hasVideo || isGif
MEDIA CONTEXT: Author attached ${mediaDescription}${imageAlt ? ` ("${imageAlt}")` : ""}.${transcriptNote} Read any legible on-screen text (including Hinglish/slang) together with the full action/reveal, and play along with the joke or premise instead of reacting only to background props or the opening frame.

// conditional: webContext
${webContext}

// conditional: contextAware && threadComments.length > 0
THREAD COMMENTS (${threadComments.length} existing replies - do NOT repeat their points):
• ${c.handle}: "${c.text}"

// conditional: take
USER POINT (MANDATORY): Express or build directly on: "${take.trim()}"

// conditional: useMyVoice && userProfile
USER VOICE PROFILE:
${userProfile}

// conditional: useMyVoice && userGuidance
CUSTOM GUIDANCE: ${userGuidance}

// conditional: humanTone
HUMAN TONE: Strictly avoid all AI writing tropes. Write with asymmetric human conversational rhythm, like texting a quick thought.

// conditional: algoMode
ALGO BOOST: Open immediately with strong high-contrast words to stop scrolling. Zero hashtags or links.

// conditional: pitchBlock, tacticBlock, spinBlock

${postRule}
${toneInstruction}
${styleInstruction}
LENGTH: Under ${maxLen} characters.
${emojiInstruction}

// conditional: previousDrafts.length > 0
AVOID REPEATING: Start differently from these recent openers: ${avoidOpeners.join(", ")}.

CORE WRITING RULES:
- Hook onto ONE specific detail, word, number, or claim in their post so it's clear you actually read it.
- Sound like a real person typing quickly on their phone on X: conversational, zero corporate filler or generic advice.
- Do not repeat stock internet lines like "nothing is ever free", "what's the catch", or "too good to be true".
- No hashtags. No em dashes. No rhetorical AI patterns (never write "not just X, but Y", "it's not about X, it's Y", "at its core", or "here's the thing").
- Do not start with an @mention or a greeting ("Hey", "Great post").

OUTPUT FORMAT:
Return EXACTLY these six lines:
VIBE: [shitpost | sarcastic | genuine question | hot take | venting | launch | observation]
MOOD: [one lowercase word]
FIT: [High fit | Okay fit | Unfit]
TAKEAWAY: [4-8 word takeaway]
INTENT: [1-Beat | Perspective | Take | Analogy | Question]
REPLY: [reply text in the selected tone]
```

### `postRule` Selection Logic
- **Ordinary Reply** (`style` is empty/`plain`, `tone` is `friendly`/`casual`/`warm`, `tactic` is empty/`auto`, `algoMode` is `false`, `spin` is not `provocative`):
  > Use an ordinary, natural conversational reaction that matches the post's genuine mood. Answer a real question when the context supports an answer. Keep excitement casual and human. Do NOT be cynical, snarky, sarcastic, or force a witty punchline or a stock 'what's the catch' joke. Do not repeat stock internet lines like 'nothing is ever free' or 'too good to be true'. When the post or attached clip is already a meme, skit, or joke, match its playful comic energy and play along with the bit instead of making a dry literal observation. Use Witty for a more deliberately playful rewrite. The selected tone takes precedence over the post's mood and habitual voice.
- **Question Post** (`isPostQuestion === true`):
  > `QUESTION POST RULE: Direct answer, dry insight, or vivid analogy. NEVER answer with another question (zero question marks).`
- **Default Statement Post:**
  > `CADENCE RULE: Pick the single most natural angle:`
  > `• 1-BEAT PUNCH: Single sharp thought, deadpan observation, or dry twist (<85 chars).`
  > `• 2-BEAT HOOK: Relatable peer reaction + fresh perspective or curiosity hook.`
  > `• MICRO-EXPERIENCE: 1-sentence lived reality or relatable observation.`

---

## 5. Stylometric Voice Profiler Prompt (`ANALYZE_VOICE`)

Analyzes up to 40 original posts and 50 past replies from the user's X profile into a ~250–320 word non-binding Markdown voice profile:

```text
You are an expert stylometric voice profiler for X (Twitter).
Analyze these real writing samples and synthesize a rich, well-rounded, non-binding Markdown voice profile (~250–320 words) combining behavioral tendencies with curated real examples.

PRIORITY WEIGHTING:
- REPLIES are the primary conversational signal (banter, dialogue, reactions to visual media).
- ORIGINAL POSTS are the secondary vocabulary and framing signal.

MANDATORY 5 SECTIONS:
### Core Energy & Persona
- [3–4 bullets on tone, confidence, intellectual stance]

### Reply Instincts & Openers
- [3–4 bullets on how they react, agree, question, or banter]

### Rhythm & Formatting
- [3 bullets on sentence length, punctuation quirks, emoji restraint]

### Natural Guardrails
- [3 bullets on what they never sound like (no corporate jargon, no artificial hype)]

### Voice Anchors (Best Real Examples)
Mirror the cadence, brevity, and personality of these examples—never copy their topics:
> "[Exact text of best reply 1]"
> "[Exact text of best reply 2]"
> "[Exact text of best reply 3]"
> "[Exact text of best post 1]"
```

---

## 6. 1-Tap Refinement Prompt (`REFINE_REPLY`)

Supports quick actions: `Shorter`, `More direct`, `Less promotional`, `Humanize`, `More assertive`, `Add humor`, `Add a question`, `Punchier`, `Softer pitch`, `Bolder`.

```text
You are an expert X reply editor. Rewrite the draft according to the instruction.

REFINEMENT: ${actionInstruction}
ORIGINAL POST: "${post}" by @${authorHandle}
${linkRuleBlock}
${mediaRuleBlock}
${threadContextBlock}
${userTakeBlock}
CURRENT DRAFT: "${draft}"
${voiceBlock}
${guidanceBlock}
${humanToneBlock}
${algoBlock}
LENGTH: Under ${maxLen} characters.
${emojiInstruction}

ANTI-AI: No em dashes (—). No buzzwords. Output ONLY the refined reply text with no quotation marks, no preamble, and no explanation.
```

---

## 7. Deterministic Anti-AI Linter (`lintReply`)

Executed on every reply **before** display, in this exact order:

1. **Strip markdown code fences:** Remove leading ```` ```[a-z]* ```` and trailing ```` ``` ````.
2. **Unwrap quotes & brackets:** Iteratively strip surrounding `"..."`, `'...'`, `“...”`, `‘...’`, `[...]`, and stray leading/trailing `[`/`]`.
3. **Em dash / En dash / Double-hyphen elimination:** Replace `\s*[—–]\s*` and `\s*--\s*` with `, `.
4. **Staging formula purge:**
   - `(it's) not just about X, (it's (also) about) Y` → `X and Y`
   - `(it's) not just X, (it's (also)) Y` → `X and Y`
   - Strip leading: `at its core,`, `here's the thing:`, `let that sink in:`, `in a world where`, `the reality is:`, `it's almost as if`.
5. **Emoji enforcement:**
   - If `allowEmoji === false`: strip all `\p{Extended_Pictographic}`.
   - If `allowEmoji === true`: strip AI-default hype emojis (`✨`, `🚀`, `🤝`) unless they appear in `userTake`.
6. **Hollow praise opener purge:** Strip leading `great post`, `incredible insight(s)`, `love this`, `so sleek!`.
7. **Buzzword & copula-avoidance eradication:**
   - Remove: `delve`, `tapestry`, `testament to`, `pivotal moment`, `evolving landscape`, `game-changer`, `beacon of`, `multifaceted`, `fosters`, `underscores`.
   - Replace: `serves as a` / `stands as a` → `is a`, `serves as` / `stands as` → `is`, `boasts` / `features` → `has`.
8. **Forced skeptical closer purge:** Remove trailing `"what's/where's the catch..."`, `"nothing is ever free (on the internet)"`, `"sounds too good to be true"` if remaining text is >= 20 chars.
9. **Question-post counter-question safeguard:** If `isPostQuestion && !allowQuestion && text.includes("?")`, strip the trailing question clause (or replace trailing `?`).
10. **Whitespace & punctuation cleanup:** Collapse spaces, collapse `,,,` / `,.` / `..`, limit blank lines to `\n\n`.
11. **Length clamping:** If `text.length > maxLen`, cut at the last sentence boundary (`.`/`?`/`!`) if past 55% of `maxLen`, else last word boundary if past 40%.
12. **Final bracket clean.**

---

## 8. Novelty / Freshness Scorer (`calculateNovelty`)

- Tokenize lowercased words (strip punctuation).
- Build bigram sets for the new draft and all `prevDrafts`.
- Compute `overlap / newBigrams.size`.
- Apply `sameOpenerPenalty = 12` if the new draft's first word matches any previous draft's first word.
- Score = `clamp(50, 100, Math.round((1 - ratio) * 100) - sameOpenerPenalty)`.

---

## 9. Human Writing Principles & Quality Rubric

### 6 Conversational Pillars (Saljoughian et al., JMR)
1. **Empathetic Understanding** — acknowledge lived difficulty or reality.
2. **Positive Regard** — disagree or build with peer respect, no hollow flattery.
3. **Topic Matching** — stick to the exact thesis, no unsolicited self-promo pivot.
4. **Linguistic Style Matching** — mirror cadence, sentence length, casing, and vocabulary.
5. **Presentness** — sound like replying in the moment, not summarizing a textbook.
6. **Genuineness** — never fabricate credentials, metrics, or fake experience.

### Evaluation Rubric (Target ≥ 85%)
| Dimension | Weight | Rejection Threshold |
| :--- | :--- | :--- |
| **Context Specificity** | 25% | Interchangeable with 10 other posts |
| **Value Contribution** | 25% | Merely restates or summarizes the post |
| **Natural Human Tone** | 20% | Contains em dashes, banned words, or hollow praise |
| **User Voice Match** | 15% | Sounds like corporate PR |
| **Author Reply Trigger** | 10% | Closed-ended or indifferent |
| **Brevity & Cadence** | 5% | Exceeds 280 chars |

---

## 10. Runtime & Security Invariants

1. **Zero `innerHTML`:** Use `document.createElement`, `textContent`, and `setAttribute` exclusively for DOM injection and sidepanel rendering.
2. **Promoted / Ad Isolation:** Skip sponsored/promoted tweets so ad copy never pollutes context.
3. **SPA Navigation Cleanup:** Clear injected highlights/badges on URL transitions, `popstate`, and post-key changes.
4. **Transient API Backoff:** Retry transient network / 503 errors with exponential backoff (250ms + jitter) on fallback models.
