# OneReply Core Logic & Architecture Specification (LOCKED)

> **Status:** **FROZEN & VERIFIED**  
> **Target Platform:** Google Chrome Extension (Manifest V3)  
> **AI Backbone:** Google Gemini (`@google/genai`) with automatic sibling fallback  
> **Last Verified:** November 16, 2026

---

## 1. System Overview & Product Philosophy

OneReply is an intelligent, high-agency reply-crafting copilot for X (Twitter). Its mission is to produce replies that sound indistinguishable from a sharp, authentic human peer—never a generic chatbot, engagement bot, or marketer.

```
                    ┌────────────────────────────┐
                    │      Active X Page DOM     │
                    └─────────────┬──────────────┘
                                  │ (content.js)
                                  ▼
                    ┌────────────────────────────┐
                    │ Multi-Paragraph Extractor  │
                    │   & Focal Context Scraper  │
                    └─────────────┬──────────────┘
                                  │ (GET_POST)
                                  ▼
                    ┌────────────────────────────┐
                    │   OneReply Side Panel      │
                    │  (State & Dials Controller)│
                    └─────────────┬──────────────┘
                                  │ (GENERATE_REPLY)
                                  ▼
      ┌───────────────────────────────────────────────────────┐
      │             Service Worker Orchestrator               │
      │  ┌─────────────────┐ ┌──────────────┐ ┌────────────┐  │
      │  │ Dynamic Tactics │ │ Rotary Dials │ │ Algo Mode  │  │
      │  └────────┬────────┘ └──────┬───────┘ └─────┬──────┘  │
      │           └─────────────────┼───────────────┘         │
      │                             ▼                         │
      │                 Multi-Angle Diversity                 │
      │                (Anti-Repeat Seed Engine)              │
      │                             ▼                         │
      │             Gemini Multi-Model Fallback               │
      │       (3.5-flash-lite ➔ 3.6 ➔ 3.8 ➔ 3.1 ➔ 2.5)        │
      │                             ▼                         │
      │                Deterministic Linter                   │
      │            (Anti-AI Law & Punctuation)                │
      └─────────────────────────────┬─────────────────────────┘
                                    │ (Response Payload)
                                    ▼
                    ┌────────────────────────────┐
                    │   Side Panel Output Card   │
                    │ (Mood, Fit, Freshness, Text│
                    └─────────────┬──────────────┘
                                  │ (INSERT_REPLY_TEXT)
                                  ▼
                    ┌────────────────────────────┐
                    │   X Native Reply Box DOM   │
                    └────────────────────────────┘
```

### Core Design Laws:
1. **Simplicity Over Option Overload:** Every dial and control has an intelligent default. A user can open any tweet and generate an elite reply with zero clicks. Advanced dials exist in a collapsible drawer for power users without cluttering the primary canvas.
2. **Core Logic is Locked:** All parsing, context extraction, state syncing, prompt templates, fallback mechanics, and insertion plumbing documented here are **frozen**. Future iterations will exclusively refine UI/UX styling.
3. **Domain Agnostic:** Prompts contain zero hardcoded post specifics. The engine extracts entities, context, and sentiment dynamically from whatever tweet is mounted.

---

## 2. End-to-End Orchestration Pipeline

### Stage 1: DOM Extraction (`extension/content.js`)
* **Target Post Identification:** Detects whether the user is on a single tweet detail view (`/status/:id`) or browsing a timeline feed.
* **Full Multi-Paragraph Extraction:** Extracts all child `div` and `span` nodes inside `[data-testid="tweetText"]`, joining paragraphs with `\n` while strictly excluding nested quote-tweet text.
* **Context Scraping:** Captures author name, `@authorHandle`, quoted post text, Twitter link card titles/descriptions, and image alt text.
* **Profile & Handle Sync:** Auto-detects the logged-in user handle from navigation DOM (`AppTabBar_Profile_Link` or `SideNav_AccountSwitcher_Button`) and stores it in `chrome.storage.local`.

### Stage 2: Context Enrichment & Stylometric Voice (`extension/service-worker.js`)
* **Voice Profile Synthesis (`ANALYZE_VOICE`):** Ingests real user samples (giving primary weight to replies and secondary weight to original posts) to produce a 5-section stylometric baseline (`Voice Tendencies`, `Tone & Banter Habits`, `Rhythm & Brevity`, `What to Avoid`, `Curated Real Anchors`).
* **Non-Binding Mandate:** Voice rules govern sentence cadence, vocabulary habits, and conversational openings without forcing rigid scripts or topic facts.

### Stage 3: Dial & Strategy Resolution
Every generation call resolves:
* **Style:** `Plain` (grounded, everyday vocabulary), `Sharp` (active verbs, high intellectual density), `Expert` (seasoned insider perspective).
* **Tone:** `Friendly` (warm peer camaraderie), `Casual` (relaxed, unforced banter), `Witty` (dry, understated irony), `Bold` (decisive, high-conviction take), `Empathetic` (supportive peer perspective), `Pro` (authoritative, tradeoff-focused).
* **Length:** `Short` (~110–155 chars, ~18–26 words), `Medium` (~150–210 chars, ~24–34 words), `Full` (~210–265 chars, ~32–44 words).
* **Tactics:** 9 tactical playbooks (see Section 3).
* **Rotary & Switches:** `pitch`, `spin`, `algo`, `emoji`, `voice`.

### Stage 4: Dynamic Diversity Engine (Anti-Repeat)
To prevent getting stuck on the same output when opening a post or clicking `Refresh`:
1. **Randomized Seed:** Fresh generations pick a randomized starting angle from the angle pool (`Math.floor(Math.random() * angleList.length)`).
2. **Deterministic Sequence on `Regen`:** Subsequent regenerations cycle forward through the remaining angles (`draftIndex % angleList.length`).
3. **Bigram Novelty Scoring:** Compares bigrams between the new draft and up to 5 previous drafts, outputting a real `Fresh X%` score (50–100%).

### Stage 5: Multi-Model Fallback Engine
Guarantees uninterrupted operation even during Gemini API high-demand spikes:
$$\text{Fallback Cascade: } \texttt{3.5-flash-lite} \longrightarrow \texttt{3.6-flash} \longrightarrow \texttt{3.8-flash} \longrightarrow \texttt{3.1-flash-lite} \longrightarrow \texttt{2.5-flash}$$
Each step includes randomized exponential jitter retry (150ms–600ms) on `503 Unavailable`, `429 RateLimit`, `ResourceExhausted`, or `Overloaded`.

### Stage 6: Deterministic Anti-AI Linter (`lintReply`)
Raw model output passes through mandatory sanitation before reaching the UI:
1. Strips markdown fences, surrounding quotes, and square bracket markers (`[...]`).
2. Converts all em dashes (`—`), en dashes (`–`), and double hyphens (`--`) into natural commas.
3. Enforces emoji rules (strips all emojis if `allowEmoji: false`; strips AI hype emojis `✨`, `🚀`, `🤝` if `allowEmoji: true`).
4. Strips hollow praise openers (*"Great post!", "Love this!"*).
5. Enforces the Question Post safeguard (strips counter-questions unless `tactic === 'question'` or `action === 'question'`).

### Stage 7: DOM Insertion & Clipboard Fallback (`INSERT_REPLY_TEXT`)
Clicking `Insert into reply ⌘Enter`:
1. Queries for an open reply composer (`div[data-testid="tweetTextarea_0"]`).
2. If closed, clicks the focal tweet's native reply icon button (`[data-testid="reply"]`), waits ~350ms for mount.
3. Focuses the editor, executes `document.execCommand('insertText', false, text)`, and dispatches an `InputEvent('input')` to activate X's React state.
4. If DOM insertion is blocked by external overlays, silently copies text to the clipboard and returns `{ ok: true, fallbackCopied: true }`.

---

## 3. The 9 Strategic Tactical Playbooks

| Tactic Key | UI Label | Strategic Objective | Prompt Instruction |
| :--- | :--- | :--- | :--- |
| `auto` | **Auto** | Context-driven optimal fit | Dynamically selects the highest-converting angle based on post context. |
| `value_first` | **Value first** | High-signal mental model | Delivers an immediate, concrete insight or practical perspective without preamble. |
| `curiosity` | **Curiosity** | Compelling engagement hook | Reacts with genuine intrigue and asks a sharp question that makes the author excited to reply. |
| `social_proof` | **Social proof** | Benchmark reality check | Grounds replies in observed data, field patterns, or industry execution realities. |
| `problem_fix` | **Problem → fix** | Pragmatic solution | Pinpoints the root bottleneck in the author's setup and suggests a sharp, realistic fix. |
| `question` | **Question** | Pointed conversation starter | Validates their point briefly, then asks an exact, pointed question about a key tradeoff. |
| `mini_story` | **Mini story** | Lived peer experience | Shares a 1-sentence lived war story or personal experience directly relating to the post. |
| `contrarian` | **Contrarian** | Respectful alternative stance | Challenges the consensus view with high conviction and a clear counter-example. |
| `direct` | **Direct** | Maximum density, zero fluff | Cuts straight to the point with zero filler. Crisp, high-density observation or take. |

---

## 4. Hardware-Inspired Dials & Controls

The bottom drawer (`Adjust ▴`) features tactile controls styled with matte charcoal surfaces (`#181A1F`), rotary angle indicators, and LED toggles:

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│ [Plain] [Sharp] [Expert]             tactic: Auto ▾                     [?]     │
├─────────────────────────────────────────────────────────────────────────────────┤
│ sales tactic                                            Auto matches post context│
│ [Auto] [Value first] [Curiosity] [Social proof] [Problem → fix]                 │
│ [Question] [Mini story] [Contrarian] [Direct]                                   │
├─────────────────────────────────────────────────────────────────────────────────┤
│ ┌───────┐   ┌───────┐   ┌───────┐   ┌───────┐   ┌───────┐                       │
│ │  (•)  │   │  (•)  │   │  [o]  │   │  [o]  │   │  [o]  │                       │
│ │ pitch │   │ spin  │   │ algo  │   │ emoji │   │ voice │                       │
│ │  off  │   │ steady│   │  off  │   │  on   │   │  on   │                       │
│ └───────┘   └───────┘   └───────┘   └───────┘   └───────┘                       │
├─────────────────────────────────────────────────────────────────────────────────┤
│ Tone:   [Friendly]  [Casual]  [Witty]  [Bold]  [Empathetic]  [Pro]              │
│ Length: [Short]  [Medium]  [Full]                                               │
│                                                                                 │
│ [                      Generate reply ↵                                       ] │
└─────────────────────────────────────────────────────────────────────────────────┘
```

1. **`pitch` (`off` / `soft`):**
   - `off`: 100% peer-to-peer conversation. Zero promotional intent.
   - `soft`: Naturally bridges the conversation to the user's project or bio if contextually appropriate.
2. **`spin` (`steady` / `provocative`):**
   - `steady`: Balanced, thoughtful, constructive tone.
   - `provocative`: Edgy, high-conviction perspective that challenges assumptions and sparks debate.
3. **`algo` (`off` / `on` — OFF by default):**
   - `off`: Normal peer conversation mode.
   - `on`: Algorithm-focused ranking mode (see Section 5).
4. **`emoji` (`on` / `off` — ON by default):**
   - `on`: Allows 1–2 natural texting emojis (`🤔`, `😅`, `👀`, `💡`, `😂`). Blocklists hype emojis (`✨`, `🚀`, `🤝`).
   - `off`: Enforces 100% emoji-free text.
5. **`voice` (`on` / `off` — ON by default if profile exists):**
   - `on`: Injects the user's synthesized Voice Profile and anchors as the foundational cadence.
   - `off`: Reverts to standard conversational style without personal stylistic quirks.

---

## 5. The Algorithm Optimization Engine (`Algo Mode`)

### Ground Truth from X's Open-Source Code (`xai-org/x-algorithm`)
In X's open-source Heavy Ranker (`home-mixer/params/param.rs`), conversation thread ranking is governed by distinct weights:

| Signal / Action | Code Weight | Algorithmic Impact on Thread Ranking |
| :--- | :--- | :--- |
| **Original Author Replies to You** | **+75x Multiplier** | **Highest in-thread rank factor.** Instantly pins the reply to the top branch. |
| **Share via Copy Link** | **20.0** | Extremely high multiplier for bookmarkable/quotable high-density insights. |
| **Mutual Follow Boost** | **+15.0 to 20.0** | Strong multiplier if the author follows the replier. |
| **Reply / Quote / DM Share** | **5.0** | ~7x higher score than a standard like (~0.7). |
| **Negative Signals** | **-31.2 to -234.0** | Mutes (-58.8), Blocks (-31.2), Not Interested (-43.2), Report (-234.0). |

### Behavior When `Algo Mode` is ON:
1. **Author Engagement Magnet:** Targets the unaddressed nuance or subtle tradeoff in the author's post, creating an open loop that practically compels the author to reply.
2. **Scroll-Stopping First 4 Words:** Uses high-contrast semantic hooks that stand out in mobile notifications and feed previews.
3. **High Information Density (Quote/Bookmark Magnet):** Formats takeaways to maximize link shares and bookmark saves.
4. **Zero Penalty Shielding:** Strictly bans external links, hashtags, and generic engagement bait (*"Thoughts?", "Agree?"*) which trigger X's conversation downvote penalties.

---

## 6. Conversational Engine Rules

### Rule A: Statement Posts (The 2-Beat Engine)
When replying to an observation, claim, story, or debate:
* **Beat 1 (Peer Reaction):** Start with an authentic, relatable human reaction validating, laughing with, or challenging the author's observation. Speak directly to the author as an engaged peer.
* **Beat 2 (Conversational Hook):** EITHER ask a pointed curiosity question about an overlooked nuance, OR share a sharp, grounded perspective on the broader reality.
* **Entities & Specifics:** Reference actual entities, tools, and numbers from the post.

### Rule B: Question Posts (The Direct Answer Engine)
When the post asks a question (*e.g., "What would ASI look like?"*):
* **Absolute Prohibition on Counter-Questions:** Replying to a question with another question sounds evasive and low-effort. Never include a question mark unless `tactic === 'question'` is explicitly selected.
* **Format A (Vivid Analogy):** Connect the question to an intuitive real-world comparison.
* **Format B (Paradigm Shift):** Reframe the premise from first principles, pointing out the unstated assumption.
* **Format C (Crisp Direct Take):** Deliver a high-conviction answer rooted in practical reality.

---

## 7. Storage Schema & Messaging Contracts

### Storage Keys (`chrome.storage.local`)
```typescript
interface OneReplyStorage {
  // Dial & Engine Settings
  oneReplyDials: {
    style: "Plain" | "Sharp" | "Expert";
    tone: "Friendly" | "Casual" | "Witty" | "Bold" | "Empathetic" | "Pro";
    length: "Short" | "Medium" | "Full";
    allowEmoji: boolean;
    useMyVoice: boolean;
    tactic: "auto" | "value_first" | "curiosity" | "social_proof" | "problem_fix" | "question" | "mini_story" | "contrarian" | "direct";
    pitch: "off" | "soft";
    spin: "steady" | "provocative";
    algoMode: boolean; // default: false
  };

  // Voice Profiling
  voiceProfile?: string;
  voiceProfileMarkdown?: string;
  customInstructions?: string;

  // Identity
  ownerHandle?: string;
}
```

### Messaging Actions (`chrome.runtime.sendMessage`)
* `GENERATE_REPLY`: Ingests post context, user take, dials state, and previous drafts; returns `{ text, takeaway, intent, mood, fit, freshness }`.
* `REFINE_REPLY`: Ingests current draft and action (`shorter`, `punchier`, `softer_pitch`, `more_human`, `bolder`, `witty`, `question`); returns `{ text, intent, freshness }`.
* `GET_POST`: Content script extracts current focal tweet context.
* `INSERT_REPLY_TEXT`: Content script mounts X's reply composer and executes native text insertion.
* `ANALYZE_VOICE`: Synthesizes 5-section Markdown voice profile from scanned tweets and replies.

---

## 8. Frozen Engineering Invariants

The following components are **STRICTLY LOCKED** against logical regressions during upcoming UI/UX styling passes:
1. **Regex Extraction & Selectors (`content.js`):** Multi-line paragraph traversal inside `[data-testid="tweetText"]` and native reply icon trigger.
2. **Deterministic Anti-AI Linter (`service-worker.js`):** Em dash conversion, quote/bracket stripping, hype emoji stripping, question post protection.
3. **Multi-Model Fallback Chain (`service-worker.js`):** Sibling model cascade with jitter retry.
4. **Diversity Engine (`service-worker.js`):** Randomized starting seed and sequential rotation across the 4 statement/question angles.
5. **Dials State Contract (`sidepanel.js`):** Two-way synchronization between `chrome.storage.local`, UI controls, and dials summary text.
