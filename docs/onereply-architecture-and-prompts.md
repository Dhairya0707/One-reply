# OneReply — Architecture Specification & Master Prompt Handbook

> **Target Audience:** Autonomous AI Agents & Engineers  
> **System:** Manifest V3 Chrome Extension (Twitter/X Context-Aware AI Copilot)  
> **Design Philosophy:** Doblique + Parth Sharma Craft Engine (Warm Alabaster `#FBFBFB` · Deep Carbon `#121316`)  
> **Core Model:** `gemini-3.5-flash-lite` (Replies) · `gemini-3.6-flash` (Voice Profiler)

---

## 1. System Architecture & Lifecycle

OneReply runs as a decoupled 3-tier Chrome Extension under Manifest V3:

```mermaid
flowchart TD
    subgraph Browser ["Chrome Browser / Twitter Tab"]
        DOM["Twitter Feed / Tweet DOM"]
        CS["content.js (Content Script)"]
        Badge["In-Page DOM Badges [💬 OneReply Context]"]
    end

    subgraph SidePanel ["Side Panel UI (sidepanel.html/js)"]
        Cap["Summary Capsule (Author, Media, Thread Badges)"]
        Drawer["Interactive Context Drawer (Media, Link, Thread List)"]
        Skel["Shimmer Skeleton Loader (4 lines + orbit dot)"]
        Comp["Composer Textarea (Live Editable)"]
        Refine["1-Tap Refine Strip (.refine-chip)"]
        Toggles["Signal Toggles (Voice, Emojis, Human Tone, Context Aware, Algo, Pitch)"]
    end

    subgraph Background ["Background Engine (service-worker.js)"]
        Router["Message Router (GENERATE_REPLY, REFINE_REPLY, ANALYZE_VOICE)"]
        Gate["Strict Toggle Gate (Zero Token Waste)"]
        PromptEngine["Prompt Assembler"]
        Gemini["Google Gemini API (gemini-3.5-flash-lite)"]
        Linter["Post-Processing Linter & Novelty Scorer"]
    end

    DOM -->|Scan DOM on scroll / popstate| CS
    CS -->|EXTRACT_POST / Thread Context| SidePanel
    CS -.->|Inject highlights & badges| Badge
    Toggles -->|Active signals only| SidePanel
    SidePanel -->|GENERATE_REPLY / REFINE_REPLY (Gated payload)| Router
    Router --> Gate
    Gate --> PromptEngine
    PromptEngine --> Gemini
    Gemini -->|Streaming/JSON| Linter
    Linter -->|text, mood, fit, takeaway, intent| SidePanel
    Comp -->|INSERT_REPLY / Clipboard| CS
    CS -->|Simulate human typing| DOM
```

---

## 2. Component Directory & Responsibilities

| File | Role | Key Mechanics |
| :--- | :--- | :--- |
| `extension/content.js` | **DOM Extraction & In-Page Badging** | • Scrapes active tweet, author handle/name, clean text, links, card metadata, and visual media (images, GIFs, video).<br>• Extracts up to 5 real subsequent replies for **Context Awareness**.<br>• Filters out ads (`isAdOrPromotedArticle`).<br>• Injects safe DOM in-page badge `[ 💬 OneReply Context ]` and purple left-border accent.<br>• Listens to SPA popstate/URL transitions for auto-cleanup. |
| `extension/sidepanel.js` | **UI Controller & State Machine** | • Compact 34px collapsed summary bar with expand/collapse chevron.<br>• **Interactive context badges**: Clicking `[🖼️ Image context]`, `[🔗 Link context]`, or `[💬 Context aware]` expands drawer and highlights target preview row.<br>• **Shimmer Skeleton Loader**: Replaces blank wait time with 4 shimmering gradient lines + pulsing orbit dot and dynamic progress updates.<br>• **1-Tap Refinement Strip**: Handles `.refine-chip` clicks (`Shorter`, `More direct`, `Less promotional`, `Humanize`, `More assertive`, `Add humor`, `Add a question`).<br>• **Strict Toggle Gating**: Only passes parameters for toggles currently ON (`useMyVoice`, `contextAware`, `humanTone`, `algoMode`, `pitch`, `allowEmoji`). |
| `extension/service-worker.js` | **Orchestration & LLM Inference** | • Calls `gemini-3.5-flash-lite` via `https://generativelanguage.googleapis.com/v1beta`.<br>• Assembles lean, conditional prompts: **omits 100% of text for toggles that are OFF**.<br>• Post-processes output with `lintReply` (stripping fences, em dashes, banned words, unclosed quotes).<br>• Calculates `calculateNovelty` against previous drafts to ensure variety. |
| `extension/build.mjs` | **Bundle & Environment Compiler** | • Fast esbuild pipeline bundling `content.js` (IIFE) and `service-worker.js` (ESM).<br>• Injects API keys and models (`__GEMINI_REPLY_MODEL__`, `__GEMINI_PROFILE_MODEL__`). |

---

## 3. Communication Contract (Message Schemas)

### A. Extract Tweet Context (`content.js` -> `sidepanel.js`)
```typescript
interface ExtractedPost {
  id: string;
  text: string;
  authorName: string;
  authorHandle: string;
  url: string;
  hasLink: boolean;
  linkUrl: string | null;
  linkDomain: string | null;
  cardTitle: string | null;
  cardContext: string | null;
  hasImage: boolean;
  hasVideo: boolean;
  isGif: boolean;
  imageAlt: string | null;
  images: string[];
  threadComments: Array<{
    handle: string;
    name: string;
    text: string;
    isGif?: boolean;
    hasMedia?: boolean;
  }>;
}
```

### B. Reply Generation Request (`sidepanel.js` -> `service-worker.js`)
```typescript
interface GenerateReplyPayload {
  type: "GENERATE_REPLY";
  post: string;
  postAuthor: string;
  authorHandle: string;
  linkUrl: string | null;
  linkDomain: string | null;
  cardTitle: string | null;
  cardContext: string | null;
  quoteContext: string | null;
  hasLink: boolean;
  hasImage: boolean;
  hasVideo: boolean;
  isGif: boolean;
  imageAlt: string | null;
  images: string[];
  take: string | null;            // Custom seed angle typed by user
  profile: string;               // Voice profile (EMPTY if useMyVoice is false)
  guidance: string;              // Custom rules (EMPTY if useMyVoice is false)
  tone: string;                  // Friendly, Casual, Sharp, Witty, Bold, Empathetic, Pro
  style: string;                 // Plain, Sharp, Expert
  length: string;                // Short (<=160 chars), Medium (<=215), Long (<=270)
  allowEmoji: boolean;
  useMyVoice: boolean;
  tactic: string;                // auto, value_first, curiosity, contrarian, etc.
  pitch: "off" | "soft";
  spin: "steady" | "provocative";
  algoMode: boolean;
  humanTone: boolean;
  contextAware: boolean;
  threadComments: Array<{ handle: string; text: string }>; // EMPTY if contextAware is false
  previousDrafts: string[];
}
```

---

## 4. Master Prompts & Skills Used

### Skill 1: Strict Toggle-Gated Generation Master Prompt
When a toggle is **OFF**, its entire block is omitted (`filter(Boolean)`), reducing prompt payload from ~3,000 tokens down to **200–350 tokens** for ~1s latency.

```text
You are an expert X (Twitter) reply writer. Write ONE authentic, human reply.

POST: "${post}" by @${authorHandle}

${linkRuleBlock}      // ONLY IF post has link: "LINK CONTEXT: domain ("title"). Directly engage with what is linked."
${mediaRuleBlock}     // ONLY IF post has media: "MEDIA CONTEXT: Author attached [GIF/video/image] (alt). React naturally to this visual punchline."
${threadContextBlock} // ONLY IF contextAware is TRUE & comments exist: "THREAD CONTEXT (N replies - do NOT repeat their points): • @handle: text"
${userTakeBlock}      // ONLY IF user entered an angle: "USER ANGLE (MANDATORY): Reply MUST express or build on: '${take}'"
${voiceBlock}         // ONLY IF useMyVoice is TRUE & profile exists: "USER VOICE PROFILE: ${userProfile}"
${guidanceBlock}      // ONLY IF useMyVoice is TRUE & guidance exists: "CUSTOM GUIDANCE: ${userGuidance}"
${humanToneBlock}     // ONLY IF humanTone is TRUE: "HUMAN TONE: Strictly purge AI tells (no 'not just X but Y', no '-ing' participle riders, no buzzwords like delve/tapestry). Asymmetric human conversational rhythm."
${algoBlock}          // ONLY IF algoMode is TRUE: "ALGO BOOST: Maximize author reply probability (+75x). High-contrast opening words. Zero hashtags or links."
${pitchBlock}         // ONLY IF pitch is 'soft': "PITCH: Softly tie to your work only if directly relevant."
${tacticBlock}        // ONLY IF tactic != 'auto': "TACTIC: ${tacticInstruction}"
${spinBlock}          // ONLY IF spin == 'provocative': "SPIN: Provocative. Edgy, high-conviction perspective that challenges assumptions."

${postRule}           // Question vs Statement 2-Beat Engine (see Skill 2 & 3 below)
TONE: ${tone}. STYLE: ${style}.
LENGTH: Under ${maxLen} characters.
${emojiInstruction}   // "EMOJI: Max 1 natural conversational emoji. No hype emojis." OR "EMOJI: Zero emojis."
${diversityBlock}     // ONLY IF regenerating: "AVOID REPEATING: draft1, draft2"

ANTI-AI: No em dashes (—). No buzzwords (delve, testament, tapestry, landscape). No generic praise.

OUTPUT FORMAT:
Return EXACTLY these five lines:
MOOD: [one lowercase word]
FIT: [High fit | Okay fit | Unfit]
TAKEAWAY: [4-8 word takeaway]
INTENT: [Perspective | Take | Analogy | Question]
REPLY: [reply text]
```

---

### Skill 2: The 2-Beat Conversational Statement Engine
When replying to normal statements, claims, or debates:
1. **Beat 1 (Peer Reaction):** Start with an authentic reaction validating, laughing with, or questioning the author's observation as an everyday peer.
2. **Beat 2 (Conversational Hook / Perspective):** Either ask a pointed curiosity question or deliver a grounded, non-obvious perspective.
3. **Specificity Mandate:** Must reference concrete entities, numbers, or tools from the tweet. Must fail if placed under any random tweet.

---

### Skill 3: The Question Post Direct-Answer Engine
When the author is asking a question:
1. **Strict Negative Rule:** **NEVER answer a question with another question!** (Zero `?` allowed).
2. **Winning Formats:**
   - **Vivid Analogy:** Connect the dilemma to an intuitive physical or real-world comparison.
   - **Paradigm Shift:** Address the unexamined premise behind their question.
   - **Crisp Direct Take:** High-conviction, grounded answer.

---

### Skill 4: WikiProject AI Cleanup & STE80 Anti-AI Slop Rules
Embedded into the Human Tone toggle and Refinement engine:
- **Zero Staging Formulas:** Purge `"not just X, but Y"`, `"at its core"`, `"here's the thing"`, `"let that sink in"`, `"that's the real win"`.
- **Zero Participle Riders:** Never tack on trailing clauses ending in `"...highlighting"`, `"...ensuring"`, `"...fostering"`, `"...showcasing"`.
- **Zero Copula Avoidance:** Never write `"serves as"` or `"stands as"` — use `"is"`, `"are"`, `"has"`.
- **Zero Buzzwords:** Purge *delve, testament, tapestry, landscape, pivotal, beacon, game-changer, seamless, elevate*.
- **Zero Punctuation Tells:** Strict ban on em dashes (`—`), en dashes (`–`), and double hyphens (`--`). Use periods or natural commas.

---

### Skill 5: Stylometric Voice Profiler (`ANALYZE_VOICE`)
Analyzes up to 40 original posts and 50 past replies from the user's X profile to build a persistent ~280-word stylometric markdown profile:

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

### Skill 6: 1-Tap Refinement Engine (`REFINE_REPLY`)
Ultra-lightweight refinement pipeline (<120 tokens):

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

## 5. Security & Edge Case Defenses

1. **Strict Zero-`innerHTML`:**
   - In-page indicators and sidepanel elements use safe `document.createElement`, `textContent`, and `setAttribute` exclusively to eliminate DOM-based XSS vulnerabilities.
2. **Promoted / Ad Tweet Isolation:**
   - `content.js` inspects SVG paths and text for sponsored signatures (`Promoted`, `Ad`) and completely skips them so advertising noise never pollutes the AI context.
3. **SPA Navigation Safety:**
   - Twitter uses client-side SPA routing (`react-root`). URL transitions, back/forward `popstate` events, and post key changes trigger `clearThreadContextHighlights()` to prevent orphaned badges.
4. **Transient API Backoff:**
   - Service worker detects transient network or 503 errors and performs an exponential backoff retry (250ms + jitter) on fallback models (`gemini-2.5-flash`, `gemini-3.1-flash-lite`).
