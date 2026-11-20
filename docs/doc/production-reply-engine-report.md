# Production Reply Engine & Ergonomics Report: Learning from Competitor Riff

> **Engineering & UX Transformation Report**  
> *Date:* 2026-11-16  
> *Objective:* Transform OneReply's UX ergonomics, post intake, and reply generation quality based directly on comparative user testing against the Riff extension on `@chanduuu_cs`'s post (`"If AGI can think like a Human. What would ASI look like ?"`).

---

## 1. Executive Summary & Root Cause Analysis

### The Problem in Previous OneReply Builds
When tested side-by-side with Riff on `@chanduuu_cs`'s question (`"If AGI can think like a Human. What would ASI look like ?"`):
1. **Inferior Reply Quality (Dry Cynical Monologue):**
   - *OneReply produced:* `"Probably something we can't even simulate in our heads 💀\n\nAt that point it is not about thinking faster, it is about solving problems we do not even know exist yet."` (166 chars)
   - *Root Cause:* Over-rigid Anti-AI negative constraints stripped away all natural warmth and spontaneous peer conversation, while voice profile samples nudged the model into cynical, academic lectures ending with death emojis (`💀`). There was zero invitation for the author to reply back.
2. **Short Length Was Broken:**
   - Instead of a snappy, conversational 100–120 character reply, OneReply either clipped awkwardly or ballooned to 166 characters because the prompt lacked an explicit 2-part conversational micro-structure.
3. **Cluttered, Vertically Stretched UI Hierarchy:**
   - OneReply divided the screen into three huge separate cards:
     1. `CURRENT POST` (which accidentally dropped line 1 of the tweet!).
     2. `ADD A THOUGHT (OPTIONAL)` (a massive 160px card taking up 45% of the viewport with bulky `<select>` dropdowns and a black "Shape my reply" button).
     3. `YOUR DRAFT` (pushed way down below the viewport fold, forcing constant scrolling to see the draft and reach the insert button).

### What Riff Got Right & What OneReply Adopted
* **Spontaneous Reaction + Engaging Question:**
  - *Riff produced:* `"That's a wild thought! 🤔 If ASI thinks like a human, would it have emotions? 😅 I'm curious what you think!"` (108 chars).
  - *Psychology:* 
    1. Spontaneous human opener (`"That's a wild thought! 🤔"`).
    2. Directly engages the core premise (`"If ASI thinks like a human"`).
    3. Ends with a compelling question that makes the author excited to reply back (`"would it have emotions? 😅 I'm curious what you think!"`).
* **Zero-Scroll Hero Ergonomics:**
  - **Hero Reply Card in the center:** Latency badge (`Done in 1.4s`), `You replying to @handle` author pill, clean editable textarea, circular character counter (`108 / 280`), freshness tag (`Fresh 100%`), intent tag (`Question`), and 1-tap refine chips (`Shorter`, `Punchier`, `More human`, `Bolder`, `Witty`, `+ Question`).
  - **Absorb-the-post-first Post Card:** Author avatar circle (`C`), display name, `@handle`, multi-line tweet text, category badge (`curious`), fit badge (`High fit`), and a 1-line takeaway strip (`Worth picking up: AGI thinking like human?`).
  - **Slim Inline `Your point` Strip:** Replaces the giant 160px card with a compact 1-line strip (`Your point: None` / click to edit).
  - **Pinned Docked Deck at the Bottom:**
    - Summary strip: `dials Plain · Friendly · Short · Emoji on` with an `[Adjust ▾]` toggle.
    - Expandable Adjust Drawer: 1-tap style tabs (`Plain`, `Sharp`, `Expert`), 1-tap tone pills (`Friendly`, `Casual`, `Witty`, `Bold`, `Empathetic`, `Pro`), length segmented control (`Short` [95–130c], `Medium` [140–190c], `Full` [200–260c]), and `[Emoji on]` / `[Emoji off]` toggle.
    - Action Row pinned at the bottom: Primary `#121316` button `Insert into reply ↳` (with direct DOM injection into X's active composer), `[ 📋 ]` Copy button, and `[ ↻ Regen ]` button.

---

## 2. Core Upgrades Implemented

### Component Comparison Table

| Component | Before (Clunky & Broken) | After (Ergonomic & High Quality) |
| :--- | :--- | :--- |
| **DOM Post Extractor** (`content.js`) | Missed setup lines (`"If AGI can think like a Human."`) on multi-paragraph tweets; dropped focal tweet on status URLs. | Recursive DOM tree walker (`extractTextFromNode`) collects all spans, `<br>`, text nodes, and emoji alts in order; preserves both paragraphs; status page focal fallback ensures 100% tweet capture. |
| **Reply Formula** (`service-worker.js`) | Monologue / lecture prompt; cold cynicism; banned natural emojis; dropped conversational questions. | **The Golden Formula:** (1) Spontaneous human opener (`"That's a wild thought! 🤔"`), (2) address actual premise, (3) compelling conversational question back to author. Natural emojis allowed when `allowEmoji !== false`. |
| **Length Calibration** (`service-worker.js`) | `Short` was either clipped at 100 chars or ballooned to 166 chars. | `Short` is calibrated to **95–130 characters** (~15–22 words) matching Riff's exact sweet spot (108 chars). `Medium` (140–190 chars), `Full` (200–260 chars). |
| **Structured Output & Takeaways** (`service-worker.js`) | Raw text only. | Structured output parses: `TAKEAWAY:` (1-line takeaway), `INTENT:` (Question/Take/Insight), and `REPLY:`. |
| **Main UI Layout** (`sidepanel.html`) | 3 bulky cards (`CURRENT POST`, `ADD A THOUGHT`, `YOUR DRAFT`); controls inside `<select>` dropdowns; insert button off-screen. | **Hero Reply Layout:** Center stage Hero Card; Slim inline `Your point`; Absorb-the-post card with takeaway strip; Pinned Docked Deck at the bottom with Adjust Drawer. |
| **1-Tap Controls** (`sidepanel.html` & `.css`) | Hidden `<select>` dropdowns requiring multiple clicks. | 1-tap segmented controls for Style (`Plain`, `Sharp`, `Expert`), 1-tap pill grid for Tone (`Friendly`, `Casual`, `Witty`, `Bold`, `Empathetic`, `Pro`), and 1-tap Length toggle (`Short`, `Medium`, `Full`). |
| **Direct X Insertion** (`content.js`) | Required manual copy and paste. | Message handler `INSERT_REPLY_TEXT` focuses X's composer (`div[data-testid="tweetTextarea_0"]`), selects content, and executes `document.execCommand('insertText')` so X's React state immediately enables the native `Reply` button. |

---

## 3. The Golden Formula Reply Prompt Specification

In `extension/service-worker.js`, the reply generation prompt was completely rebuilt:

```text
You are a specialist X (Twitter) reply-writing partner. Write ONE authentic, human reply that belongs uniquely in this conversation.

CORE WRITING PRINCIPLES:
1. SPONTANEOUS HUMAN REACTION & ENGAGEMENT:
   - On open-ended questions, theories, AI, tech, career, or life discussions: Lead with a spontaneous, natural human reaction opener (e.g., "That's a wild thought! 🤔", "Honestly the craziest part about this...", "Wild question... 👀", "Man, such a fascinating tradeoff.").
   - Never sound like an omniscient professor, academic textbook, or cynical monologue lecturing the author.
   - Address their premise with genuine curiosity and peer camaraderie.
   - Always invite the author back into the dialogue with an intriguing question or compelling takeaway (e.g., "would it have emotions? 😅 I'm curious what you think!", "do you think we'd even recognize it?").
2. ANSWER THE ACTUAL POST: You MUST engage directly with the post's actual subject.
   - If the post is about AI or philosophy, discuss that directly.
   - NEVER force coding or programming memes (e.g., "center a div", "deploy on Friday", "undefined") UNLESS the original post is explicitly about web development or software engineering.
3. VOICE FOR CADENCE, NOT TOPIC FORCING: The user's Voice Profile demonstrates rhythm, phrasing quirks, and brevity—NOT a mandate to repeat old topics. Adapt natural cadence to the topic in front of you.

OUTPUT FORMAT:
Return EXACTLY these three lines:
TAKEAWAY: [1-line crisp 4–8 word summary of what is worth picking up from the post, e.g. "AGI thinking like human?"]
INTENT: [Question | Perspective | Observation | Insight]
REPLY: [Raw reply text ONLY]
```

---

## 4. Visual Layout Architecture

```
+-------------------------------------------------------+
| [1] OneReply                 [Voice: Ready (o)]      |
+-------------------------------------------------------+
| [C] chanduu @chanduuu_cs                 [Edit] [↻]  |
| If AGI can think like a Human.                        |
|                                                       |
| What would ASI look like ?                            |
|                                                       |
| [curious] [High fit]                                  |
| | Worth picking up: AGI thinking like human?          |
+-------------------------------------------------------+
| Your point: None                               [Edit] |
+-------------------------------------------------------+
| [Y] You replying to @chanduuu_cs         Done in 1.4s |
|                                                       |
| "That's a wild thought! 🤔 If ASI thinks like a       |
| human, would it have emotions? 😅 I'm curious         |
| what you think!"                                      |
|                                                       |
| [108 / 280]  [Fresh 100%]  [Question]                 |
| [Shorter] [Punchier] [More human] [Bolder] [+ Question]|
+-------------------------------------------------------+
| =================== PINNED DOCKED DECK ============= |
| dials Plain · Friendly · Short · Emoji on  [Adjust ▾] |
|                                                       |
| (When [Adjust ▾] clicked, drawer expands upward:)     |
| [ Style: Plain | Sharp | Expert ]                     |
| [ Tone: Friendly | Casual | Witty | Bold | Emp | Pro ]|
| [ Length: Short | Medium | Full ]                     |
| [ Emoji: Emoji on / Emoji off ]                       |
|                                                       |
| [ Insert into reply ↳ ]       [ 📋 ]       [ ↻ Regen ]|
+-------------------------------------------------------+
```

---

## 5. Verification & Build Status

* **Build Execution:** `cd extension && npm run build` completed cleanly using `esbuild`.
* **Syntax Validation:** `node -c extension/*.js extension/dist/*.js` verified syntax with zero errors.
* **Transient 503 Spike Protection:** `callGeminiWithFallback` includes ~800ms jittered retry and auto-cascade across sibling Gemini models (`gemini-3.6-flash`, `gemini-3.8-flash`, `gemini-3.1-flash-lite`, `gemini-2.5-flash`), with sanitized error messages.

---

## 6. Core Logic, State Syncing & Plumbing Verification

### 1. Voice Profile State Sync & Guaranteed Voice Injection
* **Contradictory Voice Banner Fix:**
  - `updateVoiceHeaderPill()` in `sidepanel.js` checks both `voiceProfile` and `voiceProfileMarkdown` from `chrome.storage.local`.
  - If a non-empty profile string exists: sets `#btnVoiceStatus` to `ready` class and `"Voice: Ready"` AND explicitly hides `#voiceCallout` (`display: none` + `.hidden`).
  - Added global `.hidden { display: none !important; }` in `sidepanel.css`.
  - Only displays the setup banner (`display: flex`) when no profile has been built yet.
* **Guaranteed Baseline Voice Injection:**
  - In `service-worker.js`: In both `GENERATE_REPLY` and `REFINE_REPLY`, when `useMyVoice !== false`, the engine validates that the user's authentic Voice Profile and Voice Anchors are loaded and injected with a mandatory directive: *"You MUST adopt the user's authentic Voice Profile and Voice Anchors as the primary baseline foundation for rhythm, sentence length, and vocabulary habits. Blend the selected style and tone seamlessly into this personal voice."*
* **Exposed Voice Status in Dials:**
  - Added boolean state `useMyVoice: true` (default `true` when profile exists).
  - Bottom summary bar displays `dials My Voice · Plain · Friendly · Short · Emoji on` (or `dials Standard · Plain · ...` if disabled).
  - `#btnToggleMyVoice` in the Adjust Drawer provides instant 1-tap toggling.

### 2. Auto-Opening `Insert into reply` Handler (`content.js` & `sidepanel.js`)
* **Multi-Stage Composer Insertion:**
  1. Checks for an active composer (`div[data-testid="tweetTextarea_0"]`).
  2. If unopened, locates the focal tweet via `message.postId` or primary column focal tweet, and programmatically clicks its native reply button (`[data-testid="reply"]`).
  3. Waits ~350ms for X's reply modal or inline composer to mount.
  4. Focuses the mounted composer, selects existing content, executes `document.execCommand('insertText', false, textToInsert)`, and dispatches a bubbling `InputEvent('input')` so X's React state immediately lights up the native `Reply` button.
  5. Never auto-clicks X's `Reply` button.
  6. If insertion still cannot find a target box, copies to clipboard and returns `{ success: true, fallbackCopied: true }`, prompting the sidepanel to display `"Copied — paste into X"`.

### 3. Anti-Repeat `Regen` & Real `Fresh %` Calculation
* **Per-Post Draft Tracking:**
  - `previousDrafts = []` is tracked per `currentPostId` in `sidepanel.js` (cleared whenever `currentPostId` changes).
  - Pushes every generated and refined draft into `previousDrafts` (keeping up to 5) and passes them to `service-worker.js` on every generation and refinement.
* **Anti-Repeat Mandate in Gemini:**
  - Explicitly instructs Gemini not to reuse any opening phrase, sentence structure, or conversational angle from `previousDrafts`.
* **Algorithmic Novelty / Freshness Calculation:**
  - `calculateNovelty(text, previousDrafts)` computes word and bigram Jaccard/overlap distance against previous drafts, with an additional penalty if the opening word repeats.
  - Returns a real computed score (e.g., `Fresh 88%`, `Fresh 95%`) displayed on the `#freshnessBadge`.

### 4. Session Persistence for Dial Settings
* **Local Storage Sync:**
  - Dial settings (`style`, `tone`, `length`, `allowEmoji`, `useMyVoice`) are persisted in `chrome.storage.local` under `oneReplyDials`.
  - Automatically restored on startup via `loadDialSettings()`, syncing active UI classes across style segments, tone pills, length segments, emoji toggle, and voice toggle.

