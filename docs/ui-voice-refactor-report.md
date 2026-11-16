# UI & Voice Adoption Refactoring Report (2026-11-16)

This report details the production-grade refactoring of the OneReply Chrome Extension UI and Voice Adoption flow.

---

## 1. Architectural Separation: Daily Drafting vs. Voice Studio

Previously, Voice Adoption controls, raw profile textareas, and guidance rules were placed in an accordion on the main drafting panel, cluttering daily reply composition.

### Changes Implemented:
* **Strict View Separation**: The Side Panel now hosts two dedicated views:
  1. `view-drafting`: Streamlined daily reply workflow.
  2. `view-voice`: Full **Voice Studio** dedicated to profile adoption, synthesis, and guidance.
* **Top Header & Interactive Voice Status Pill**:
  * Displays the brand mark (`1`), title, and an interactive pill:
    * **`Voice: Ready`**: Shown with an emerald indicator dot when a profile is saved in local storage.
    * **`Set up voice →`**: Shown when no profile exists.
  * Clicking the pill navigates directly into **Voice Studio**.
* **First-Run Callout Card**:
  * If no voice profile exists, a single compact callout card appears above the "Current Post" block with a button: `Set up your voice →`.
  * The callout automatically hides once a profile is generated.
* **Clean Daily Drafting Loop**:
  * Focuses exclusively on: **Current Post** -> **Add a thought (optional)** -> **Approach & Length** -> **Shape my reply** -> **Draft Output + Copy**.

---

## 2. Dedicated Voice Studio Structure

Voice Studio is organized into three distinct vertical cards:

### Card 1: Track A — Original Posts (Max 20)
* **Purpose**: Learns core vocabulary, sentence rhythm, and framing from top-level posts.
* **Strict Tab Guard**:
  * Checks the active tab in real time.
  * Enabled only when the user is on their profile's main Posts tab (`x.com/<handle>` or `twitter.com/<handle>`, with no subpaths like `/with_replies`, `/media`, `/status/`, etc.).
  * If not on the Posts tab, displays: `Open your X Profile → Posts tab to scan` and disables the scan button.
* **Controls**:
  * `[ Scan Posts ]` (toggles to `[ Stop Scan ]` while running).
  * Live count badge: `X / 20 posts saved`.
  * Independent `[ Clear posts ]` action.
* **Storage**: Saved strictly under `adoptedPosts` (deduplicated by status ID).

### Card 2: Track B — Replies (Max 30 • Primary Voice Signal)
* **Purpose**: Learns conversational hooks, tone moderation, and reply structure.
* **Strict Tab Guard**:
  * Enabled only when the active tab is on `/with_replies` or the Replies tab element has `aria-selected="true"`.
  * Otherwise displays: `Switch to your X Profile → Replies tab to scan` and disables scanning.
* **Extraction Rules**:
  * On `/with_replies`, X renders parent context tweets above replies. The extractor strictly filters for tweets authored by the profile owner (`@handle`) using `[data-testid="User-Name"]` and status links `/<handle>/status/<id>`.
  * Parent context tweets authored by other accounts are discarded.
  * Pure reposts (`[data-testid="socialContext"]` containing "reposted") are ignored.
* **Controls**:
  * `[ Scan Replies ]` (toggles to `[ Stop Scan ]` while running).
  * Live count badge: `Y / 30 replies saved`.
  * Independent `[ Clear replies ]` action.
* **Storage**: Saved strictly under `adoptedReplies` (deduplicated by status ID; never merged with `adoptedPosts`).

### Card 3: Synthesized Voice Profile & Custom Rules
* **Synthesis Engine**:
  * `[ Build / Rebuild Voice Profile ]` is disabled until at least one sample is saved.
  * Sends collected samples to Gemini with a structured prompt, returning a compact JSON style guide covering voice summary, sentence style, vocabulary, tone, humor/emojis, reply habits, and things to avoid.
* **Editable Profile**: Textarea allowing fine-tuning of the generated profile.
* **Custom Instructions**: Dedicated section for custom rules (e.g. "avoid corporate jargon; keep under 2 sentences") with a `[ Save Rules ]` button and feedback confirmation.

---

## 3. In-Page Floating X Scan Pill & Scroll Restoration

* **Floating Pill**: Fixed at the bottom-right of the X viewport during active scanning (`#121316` surface, white text, subtle shadow and green indicator).
  * Displays live progress: `Scanning Posts (7/20)...` or `Scanning Replies (12/30)...`
  * Includes an in-page `[Stop]` button so users can halt the scan directly from X.
* **Scroll Restoration**: Remembers the initial scroll position before auto-scrolling begins, and smoothly scrolls back to the exact initial position upon completion or cancellation.

---

## 4. Tab Guard Cleanup & Consolidation

* **Evaluated `extension/tab-guard.js`**:
  * Determined to be a redundant, standalone untracked file not included in the extension build or referenced by `sidepanel.html`/`sidepanel.js`.
  * Merged its reserved path keywords (`jobs`, `grok`, `premium`, `analytics`, `ads`, `pro`, `verified`, `download`, `about`, `account`, etc.) into `content.js` to maximize profile detection precision.
  * Safely removed `extension/tab-guard.js`.

---

## 5. UI Polish & Design System Alignment

* **Aesthetic**: Minimal, crisp card aesthetic:
  * White surfaces (`#FFFFFF`).
  * Subtle borders (`#E4E4E4`).
  * Primary actions in dark charcoal/black (`#121316`) with white typography.
  * Status accents in emerald green (`#10B981`) for ready indicators.
* **No Unstyled Text Links**: All interactive actions (`Scan Posts`, `Scan Replies`, `Build Profile`, `Clear`, `Refresh`, `Save Rules`, `Copy`, `Shape my reply`) are proper styled `<button>` elements with hover, active, focus-visible, and disabled states.
* **Manifest Permissions**: Added `tabs` permission to `manifest.json` for tab navigation listeners.

---

## 6. On-Page Visual Highlight Box on X

* **Real-Time Visual Feedback**: During active scanning, whenever an article is validated and saved:
  * A clear highlight box is applied to the tweet element (`outline: 2px solid #4BA8F7`, `border-radius: 12px`, subtle background tint `rgba(75, 168, 247, 0.06)`).
  * A corner badge is attached to the tweet reading `✓ Captured #N` (`#121316` background, `#FFFFFF` 11px font).
  * Parent context tweets and third-party reposts remain completely unhighlighted, giving immediate visual clarity on what is being captured.
* **Clean Restoration**: When scanning completes or is stopped, all outlines and corner badges are cleanly removed from the DOM before scroll position is restored.

---

## 7. Compact Scrollable Sample Preview & Item Deletion

* **Preview Box**: Inside both Track A (Posts) and Track B (Replies), a scrollable preview container appears whenever 1 or more samples are saved.
* **Layout & Controls**:
  * Formatted rows with index numbers (`01`, `02`...), 2-line clamped text snippets, and individual `×` deletion buttons.
  * Allows users to review their captured writing samples and discard individual posts or replies before building the voice profile.
  * Collapsible via a `Hide samples` / `Show samples` toggle button (expanded by default after scanning).

---

## 8. Counter Synchronization & Navigation Shortcuts

* **Strict Counter Sync**: The count pill (`X / 20 posts saved`, `Y / 30 replies saved`) and status subtitle (`Saved X posts from @handle`) always derive from the exact same `adoptedPosts.length` and `adoptedReplies.length` state to prevent any count mismatch.
* **Auto-Discovered User Handle**: Resolved using a strict fallback order:
  1. Stored `ownerHandle` in `chrome.storage.local`.
  2. Querying active X tab's DOM for `a[data-testid="AppTabBar_Profile_Link"]` or account switcher.
  3. Parsing the current X profile URL.
* **Navigation Shortcut Buttons**:
  * **Track A**: `Open Posts Tab ↗` navigates the active tab directly to `https://x.com/${handle}`.
  * **Track B**: `Open Replies Tab ↗` navigates directly to `https://x.com/${handle}/with_replies`.
  * If unauthenticated, directs to `https://x.com` and displays a sign-in hint.
* **Reactive Guard Update**: Tab guard listens to `chrome.tabs.onUpdated` so the badge flips to green immediately upon navigating to the target tab without requiring a manual reload.

---

## 9. Extended Limits, Smart Filtering & Non-Binding Synthesis (Update 2)

* **Expanded Capture Caps**:
  * Track A (Original Posts): Expanded from 20 to **40** (`Max 40`).
  * Track B (Replies): Expanded from 30 to **50** (`Max 50 • Primary Signal`).
  * Auto-Scroll Budget: Increased from 50 to **100 attempts** with bounded termination (stops when scroll height ceases to change or when target count is reached).
* **Smart Low-Signal Filter**:
  * Excludes noise and 1-word reactions (e.g. `"Yeah 😂"`, `"Yess"`, pure emojis).
  * Measures substantive word count by stripping URLs and emojis: requires at least **3 real words** unless it contains a clear question (`?`) with at least 2 words.
  * Discards pure reposts and retweets without commentary.
* **Lightweight Media Awareness**:
  * Inspects the immediate parent tweet above the reply in thread context on `/with_replies`.
  * Detects images, videos, and preview cards (`tweetPhoto`, `videoPlayer`, `videoComponent`).
  * Attaches `reactingToMedia: true` to the saved reply sample so the synthesizer understands when concise banter was responding to visual context.
* **Non-Binding Markdown Voice Profile Synthesis (`gemini-3.5-flash-lite`)**:
  * Primary conversational signal derived from `adoptedReplies`, supplemented by `adoptedPosts`.
  * Generates clean **Markdown** (~180–220 words) with 4 exact sections:
    - `### Core Energy & Tone`
    - `### Reply Instincts`
    - `### Rhythm & Formatting`
    - `### Natural Guardrails`
  * Strict non-binding constraint: models flexible underlying tendencies ("tends to...", "often...") rather than rigid scripts, templates, or hardcoded sample catchphrases.

---

## 10. Dual Model Architecture, Curated Voice Anchors & UI Polish (Update 3)

* **Dual Model Configuration in `.env` & Build Bundler**:
  * `GEMINI_PROFILE_MODEL=gemini-3.6-flash`: High-intelligence synthesis model dedicated exclusively to Voice Studio analysis and sample decoding.
  * `GEMINI_REPLY_MODEL=gemini-3.5-flash-lite`: Fast, low-latency drafting model dedicated to daily Side Panel reply generation.
  * Robust fallback handling in `service-worker.js` with `callGeminiWithFallback()`.
* **Richer Voice Profile with Real Voice Anchors (~250–320 words)**:
  * Generates clean Markdown with 5 required sections:
    1. `### Core Energy & Persona` (3–4 specific bullets on natural tone and perspective)
    2. `### Reply Instincts & Openers` (3–4 bullets on reactions, banter, and visual media responses)
    3. `### Rhythm & Formatting` (3 bullets on sentence length, casing, punctuation, and emojis)
    4. `### Natural Guardrails` (3 bullets on anti-patterns to avoid)
    5. `### Voice Anchors (Best Real Examples)`: Instructs Gemini to select the **4 best replies** and **2 best original posts** from the user's actual samples as blockquotes (`> "..."`), preceded by: *"Mirror the cadence, brevity, and personality of these examples—never copy their topics."*
* **Refined Voice Studio UI**:
  * **Card Header Row**: Clean muted tabular counts on the right (`0 / 40`, `0 / 50`).
  * **Slim 32px Status Bar**: Compact `#F4F5F7` bar with green/amber status dot, concise status message, and inline navigation link (`Open Posts ↗` / `Open Replies ↗`).
  * **2-Control Action Row**: Full-width primary dark button (`[ Scan Posts ]` / `[ Scan Replies ]`) paired with a subtle ghost `Clear` text button.
  * **Polished Voice Profile Display Card**: Formatted `#FBFBFB` card (`font-family: inherit`, `13px`, `line-height: 1.55`, `8px` radius) with a clean `Edit` toggle button for manual tweaking.

---

## 11. Verification & Build
* Rebuilt using `npm run build` inside `extension/`.
* Bundles `dist/service-worker.js` (ESM) and `dist/content.js` (IIFE).
* Verified syntax with `node -c` on all extension files.
