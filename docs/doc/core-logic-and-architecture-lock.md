# OneReply — Architecture, Features & Engine State Lock

> **Document Version:** `2.0.0-LOCKED`  
> **Status:** Production-Ready Baseline (Generation Quality & Speed Locked)  
> **Purpose:** Comprehensive technical state handover for autonomous AI agents, designers, and engineers prior to major UI/layout refactoring.

---

## 1. System Identity & Core Philosophy

**OneReply** is a high-speed, laser-focused **X (Twitter) AI Reply & Engagement Copilot** built as a Manifest V3 Chrome Extension.

Unlike generalist tools that compromise reply tone across LinkedIn, Slack, and email, OneReply is optimized exclusively for **X conversational culture**:
- **Sub-Second Speed:** ~0.2s–0.4s inference using Groq LPUs (`qwen/qwen3.8-27b`) with graceful fallback to NVIDIA Nemotron.
- **Specific Hooking (Anti-Generic):** Replies latch directly onto a specific noun, number, claim, or punchline from the author's tweet rather than giving vague, high-level commentary.
- **Natural Cadence:** Strictly purges rhetorical AI tropes (no *"it's not about X, it's about Y"*, no em dashes, no generic praise like *"great post!"*).
- **Zero-Friction Insertion:** Direct DOM injection into the X tweet composer without automated posting (user retains full control).

---

## 2. Directory & Repository Map

```
One-reply-dm/
├── extension/                       # Primary Chrome Extension (Manifest V3)
│   ├── manifest.json                # MV3 config: sidePanel, content_scripts, permissions
│   ├── .env                         # API keys & model identifiers (GROQ_KEY, NVIDIA_API_KEY)
│   ├── build.mjs                    # esbuild script: bundles service worker & content script
│   ├── content.js                   # In-page DOM scanner, tweet extractor & composer injector
│   ├── service-worker.js            # Background engine: LLM caller, prompt assembler & linter
│   ├── sidepanel.html               # Extension UI shell (composer, capsule, dials, drawers)
│   ├── sidepanel.js                 # UI controller, state sync, 1-tap refine handlers
│   ├── sidepanel.css                # Visual theme & responsive layout stylesheet
│   ├── assets/                      # Icons & branding static assets
│   └── dist/                        # Compiled extension outputs loaded by Chrome
│       ├── service-worker.js
│       └── content.js
│
├── docs/                            # Research & Engineering Specifications
│   ├── onereply-architecture-and-prompts.md   # Master prompt handbook & stylometrics
│   ├── reply-orchestration-architecture.md    # Pipeline architecture specification
│   ├── human-writing-engine.md                # Anti-AI linguistic heuristics & lint rules
│   ├── x-algorithm-and-ranking.md             # Reverse-engineered X algorithm weights
│   └── skills/                                # Downloaded domain skills
│
└── DEMO/                            # Competitor Breakdown & Design Systems
    ├── 1.1.0_0/                     # Decompiled Riff extension reference
    └── desing-sys/                  # Parth Sharma / Wensity Craft Design System guides
```

---

## 3. End-to-End Orchestration Architecture

```mermaid
flowchart TD
    subgraph Browser_Tab ["X (Twitter) Active Tab"]
        DOM["X DOM (Tweets, Feed, Reply Dialogs)"]
        CS["content.js (Content Script)"]
        DOM <-->|Scan DOM & Listeners| CS
    end

    subgraph SidePanel_UI ["Chrome Side Panel (sidepanel.html / js)"]
        Summary["Post Capsule & Context Badges"]
        TakeInput["User Angle / Take Input"]
        ResultArea["Live Composer Textarea"]
        Dials["Dial Strip (Voice, Emoji, Algo, Tone, Style)"]
        Chips["1-Tap Refine Chips (Shorter, Punchier, Witty...)"]
    end

    subgraph Background_Engine ["Service Worker (service-worker.js)"]
        Router["Message Router (GENERATE_REPLY, REFINE_REPLY)"]
        PromptAssembler["Single-Pass Composite Prompt Engine"]
        LLM["Groq LPU (qwen/qwen3.8-27b) ~0.3s"]
        Linter["Deterministic Anti-AI Linter (Regex + Punctuation)"]
        Novelty["Novelty / Freshness Scorer (Bigram Jaccard)"]
    end

    CS -->|POST_CONTEXT (Text, Media, Quoted, Parent)| SidePanel_UI
    SidePanel_UI -->|GENERATE_REPLY Payload| Router
    Router --> PromptAssembler
    PromptAssembler --> LLM
    LLM -->|Raw Completion| Linter
    Linter --> Novelty
    Novelty -->|Clean Draft + Metadata| ResultArea
    ResultArea -->|INSERT_REPLY| CS
    CS -->|Dispatch Clipboard Paste Event| DOM
```

---

## 4. Current Feature Set & Capabilities

### A. Context Harvesting (`extension/content.js`)
1. **Focal Post Extraction:** Scrapes post text while converting custom Twitter emoji `<img>` tags back into authentic Unicode emojis via `alt` attributes.
2. **Quoted Tweet Detection:** Isolates nested quote-tweets so the engine knows both the original tweet and the quote frame.
3. **Parent Thread Context (`parentContext`):** Automatically reads the preceding tweet in a thread so replies deep in conversations stay coherent.
4. **Media & Link Extraction:**
   - Detects images, video players, and GIFs.
   - Extracts link cards, destination titles, and external domains (e.g. `github.com`, `omfgdogs.com`).
   - Gathers image alt descriptions for image-aware replies.
5. **Thread Awareness (`threadComments`):** Captures top 3–5 existing comments to ensure the generated reply doesn't repeat what others already said.
6. **Zero-Click Composer Insertion:** Dispatches synthetic `paste` events to fill X's Draft.js editor without triggering anti-bot protections; clipboard fallback if unfocused.

### B. High-Speed Model Pipeline (`extension/service-worker.js`)
- **Primary Engine:** Groq API running `qwen/qwen3.8-27b` (~0.25s–0.4s typical response).
- **Fallback Engine:** NVIDIA NIM running `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning`.
- **Single-Pass Structured Generation:** Generates emotional vibe classification, mood, fit, takeaway summary, and finished reply in one roundtrip.

### C. The Anti-AI Deterministic Linter (`lintReply`)
After generation, text passes through a zero-latency client-side sanitizer:
- **Em Dash Elimination:** Converts `—` and `--` into natural conversational commas or periods.
- **Rhetorical AI Pattern Purge:** Strips *"not just X, but Y"*, *"at its core"*, *"here's the thing"*, *"the reality is"*.
- **Buzzword Scrub:** Eliminates words like *delve, tapestry, game-changer, multifaceted, pivotal*.
- **Question Post Guardrail:** When answering a question post, strictly prevents answering with a counter-question unless explicitly asked.
- **Opener Variety Guard:** Compares the new draft against recent drafts to prevent repetitive openings (*"I've noticed...", "The biggest issue..."*).

### D. User Controls & Dials (`extension/sidepanel.js`)
- **Stylometric Voice Profiling (`My Voice`):** Few-shot anchor matching from the user's authentic tweet history.
- **Emoji Switch:** Natural, context-appropriate emojis when active; strictly stripped when toggled off.
- **Tactic Archetypes:** *Auto, Value First, Curiosity, Social Proof, Problem $\rightarrow$ Fix, Sharp Question, Mini Story, Contrarian, Direct*.
- **Length Modes:** *Short ($<140$ chars), Medium ($<190$ chars), Full ($<260$ chars)*.
- **Tone Matrix:** *Friendly, Casual, Sharp, Witty, Bold, Empathetic, Pro*.
- **1-Tap Refinement Strip:** *Shorter, Punchier, More Human, Bolder, Witty, Softer Pitch, + Question*.

---

## 5. Master Prompt Specification (Locked)

```text
You are an everyday peer on X (Twitter). Write ONE authentic, human reply.
POST by [Author Display Name] (@[handle]): "[Full Tweet Text]" [Quoting: "[Quoted Tweet]"]
[CONVERSATION CONTEXT: This post is replying to @[parentHandle]: "[Parent Tweet Text]"]
[LINK CONTEXT: [domain] ("[title]"). Directly engage with what is linked.]
[MEDIA CONTEXT: Author attached [image/GIF/video] ("[image alt]"). React naturally without describing it back.]
[THREAD COMMENTS: [Up to 3 existing comments - do NOT repeat their points]]
[USER POINT (MANDATORY): Express or build directly on: "[User Input Take]"]
[USER VOICE PROFILE: [Stylometric Anchors & Cadence Rules]]
[CUSTOM GUIDANCE: [User Instructions]]
[PITCH / TACTIC / SPIN INSTRUCTIONS]
[QUESTION POST RULE OR CADENCE RULE]
TONE: [Selected Tone]
LENGTH: Under [maxLen] characters.
EMOJI: [Include 1 natural conversational emoji OR Strictly zero emojis]
[AVOID REPEATING: Start differently from these recent openers: [recent openers list]]

CORE WRITING RULES:
- Hook onto ONE specific detail, word, number, or claim in their post so it's clear you actually read it.
- Sound like a real person typing quickly on their phone on X: conversational, punchy, zero corporate filler or generic advice.
- No hashtags. No em dashes. No rhetorical AI patterns (never write "not just X, but Y", "it's not about X, it's Y", "at its core", or "here's the thing").
- Do not start with an @mention or a greeting ("Hey", "Great post").

OUTPUT FORMAT:
Return EXACTLY these six lines:
VIBE: [shitpost | sarcastic | genuine question | hot take | venting | launch | observation]
MOOD: [one lowercase word]
FIT: [High fit | Okay fit | Unfit]
TAKEAWAY: [4-8 word takeaway]
INTENT: [1-Beat | Perspective | Take | Analogy | Question]
REPLY: [reply text matching this exact VIBE and cadence]
```

---

## 6. Current Rough UI State vs. Planned Shift

```
+-------------------------------------------------------+
|  OneReply — X Reply Drafts                  [x]       |
|  * Co-pilot active                      * Voice ready |
+-------------------------------------------------------+
|  (@author) Post Capsule [High Fit] [Refresh]          |
|  [+ Add your angle or point (press Enter to draft)...]|
+-------------------------------------------------------+
|  Replying to @handle      Done in 0.3s     71 / 280   |
|                                                       |
|  [ Main Editable Reply Draft Textarea               ] |
|  "the fact that 48B is still streaming responses at   |
|   30,000 feet is a flex 😭"                           |
|                                                       |
|  [Fresh 100%] [1-Beat]                                |
|  [Shorter] [Punchier] [More Human] [Bolder] [Witty]   |
+-------------------------------------------------------+
|  [Plain, Friendly, Short · Thread off]      [Adjust]  |
|  [      Insert into reply       ]   [Copy]  [Regen]   |
+-------------------------------------------------------+
```

### Planned Visual Shift (Parth Sharma / Wensity Craft Engine):
1. **Concentric Double-Border Framing:** Replace standard borders with mathematical padding geometry ($R_{\text{inner}} = R_{\text{outer}} - P$).
2. **Directional Specular Lighting:** 1px top-edge highlight hairlines on action capsules and buttons.
3. **Tactile Micro-Interactions:** 5-layer decoupled hover transitions governed by `cubic-bezier(.23, 1, .32, 1)`.
4. **Physical Metaphor / Studio Theme:** Hardware-grade Alabaster / Deep Carbon theme with refined typography and responsive layout.

---

## 7. Verification & Run Commands

```bash
# Navigate to extension directory:
cd extension

# Build extension bundles:
npm run build

# Expected build output:
# Built successfully with active provider: GROQ (qwen/qwen3.8-27b).

# Chrome Load Path:
# Load unpacked from: One-reply-dm/extension (or dist/ directory)
```
