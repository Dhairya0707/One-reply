# OneReply — Website & Control Plane Redesign Blueprint

> **Status:** Pass 1 Implemented & Build-Verified (2026-11-25); Pass 2 Enhancements Queued Below  
> **Primary Visual Reference:** `extension/sidepanel.html`, `extension/sidepanel.css`, `extension/sidepanel.js`  
> **UI & Copy Standards:** `docs/ui/parth-sharma.md`, `docs/ui/wensity-layout.md`, `docs/ui/wensity-typo.md`, `docs/ui/wensity-ui-copy.md`  
> **Product & Pricing Lock:** `docs/working/website.md` (Nov 22, 2026 Lock) & `docs/working/plan-chatgpt.md`  
> **Supersedes:** `apps/web/WENSITY_REPLACEMENT_PLAN.md` (incomplete draft from prior pass)

---

## 1. Purpose & Core Design Direction

Turn the existing `apps/web` application into a cohesive, production-grade editorial website and authenticated Control Plane that feels like a **spacious web counterpart to the Chrome Side Panel** (`extension/sidepanel.html`)—never a generic AI SaaS template.

### Non-Negotiable Rules
1. **Shared DNA with the Side Panel:** Same obsidian/alabaster dual-theme palette, indigo focus accents, emerald status cues, WebGL aurora + mesh + grain backdrop, concentric `.craft-frame > .craft-inner` double-borders with `1px` top specular catchlights, and `cubic-bezier(0.23, 1, 0.32, 1)` motion curves.
2. **Strict `docs/ui` Discipline:**
   - **Zero eyebrows/kickers** above headings (`Native Workflow`, `Core Architecture`, `STEP 01`, `Transparent Pricing`, etc. must all be removed).
   - **Zero gradient-clipped headlines**, **zero italics**, and **zero decorative monospace** on prose or badges (`font-mono` is strictly for tabular counters, timings, handles, code/tokens, and `<kbd>` shortcuts).
   - **Plain, verifiable sentence-case copy** (`wensity-ui-copy.md`): no AI filler (*unlock, unleash, supercharge, cutting-edge, seamless, revolutionary*).
   - **Rhythm, not sameness** (`wensity-layout.md`): alternate open editorial statements, one flagship interactive X + Side Panel showcase, stepped hairlined flows, asymmetric feature splits, and structured pricing/FAQ rather than wrapping every section in identical rounded cards.
3. **True Dark & Light Mode Parity:** Support both Dark (default `#07080b`) and Light (`html.light`, `#f5f6f9`) across landing, auth, onboarding, and dashboard, synchronized with `AuroraShaderBackground` (`u_theme`). Remove all hardcoded dark-only hexes (`bg-[#09090b]`, `bg-[#0c0c0e]`, `hover:text-white`, `border-white/[0.1]`).
4. **Locked Pricing Accuracy:** Follow the Nov 22, 2026 lock in `docs/working/website.md`:
   - **Free (`$0/month`)** — Getting started (20 daily drafts, Chrome side panel, context extraction, anti-AI linter, basic voice setup).
   - **Creator (`$4.99/month`, Primary Recommended)** — Individual X creators who want personalized replies in their own voice at higher daily limits.
   - **Legend (`Coming Soon`, Non-purchasable)** — Future high-usage individual creator tier (clearly marked Coming Soon, no checkout).
   - **Monthly billing only. No annual toggle, no "Save 20%", no free trial, no "$15/$19 Pro Operator", no fake "Unlimited" claims.**
5. **Real Brand Identity:** Use the geometric quotation-mark + reply-hook symbol from `docs/branding/icon.svg` everywhere instead of the `"1R"` square placeholder. Keep old mascot sprites (`apps/web/public/mascots/`) retired from the marketing UI.
6. **Honest Data Only:** Remove all mocked metrics (`40 posts`, `50 replies`, `98% Cadence Match` in `dashboard/page.tsx`) and remove the microphone-based `VoiceAuroraWave` orb from text-only Voice Studio.

---

## 2. Wensity UI Registry Audit & Free Component Mapping

### A. Current Project State (`wensity_inspect_project` & `wensity_auth_status`)
* **Project:** `apps/web` (Next.js `15.2.3`, TypeScript, React `19.0.0`, Tailwind CSS `3.4.17`, `pnpm`).
* **Auth Status:** `authenticated: false` (`proSource: false`). Only **Free** Wensity components & primitives (`accessLabel: "Free"`) are installable. Per Wensity policy, **no `Needs Pro` blocks** (e.g., Wensity Pro Pricing/Hero/FAQ/Comparison/Footer blocks) will be installed or recreated—all page sections will be composed cleanly using **Free Wensity UI Primitives + OneReply Craft Shells**.
* **Critical Token Gap Found:** `wensity_inspect_project` reported `"primitiveTokensBlockPresent": false` in `apps/web/src/app/globals.css`. Components already in `src/components/wensity/` (such as `animated-tabs.tsx`) reference `--primitive-surface-hover` and `--primitive-ring`, which are currently undefined until Wensity's token block is installed and mapped to OneReply's CSS variables.

### B. Audit of Already-Installed Wensity Components (`src/components/wensity/`)
| File | Status | Decision |
| :--- | :--- | :--- |
| `copy-button.tsx` | Used in Demo & Dashboard | **Keep & standardize** — ideal for copying reply drafts and extension pairing tokens. |
| `shimmering-skeleton-wrapper.tsx` | Used in Demo | **Keep** — use alongside Wensity `skeleton` for real dashboard/API loading states. |
| `text-shimmer.tsx` | Used in Hero pill | **Keep selectively** — use subtly without violating eyebrow bans. |
| `multi-select-token-pills.tsx` | Installed, unused | **Use in Voice Studio** — power an interactive Avoid-List / Banned Phrases chip editor synced into `customGuidance`. |
| `animated-tabs.tsx` | Installed, unused | **Retire or reserve** — designed for photo card decks; prefer Wensity `tabs` primitive for UI controls. |
| `cool-button.tsx` | Installed, unused | **Remove/leave unused** — red conic-gradient border clashes with OneReply's monochrome/indigo craft aesthetic. |
| `voice-aurora-wave.tsx` | Used in Demo & Dashboard | **Remove from Voice Studio & Demo** — it is a microphone audio orb (`navigator.mediaDevices.getUserMedia`), which misleads users because OneReply analyzes X text samples, not spoken audio. |

### C. Free Wensity Primitives & Micro-Interactions to Install (`accessLabel: "Free"`)

Instead of hand-rolled `<button>`, `<input type="checkbox">`, raw `<textarea>`, custom `.seg-btn` divs, custom FAQ toggles, or raw `<div>` alerts, install and wrap these verified **Free** Wensity components (`npx wensity@latest add ...` / `wensity_plan_install` + `wensity_install`):

| Wensity Slug | Category | NPM Deps | Where We Use It (Replacing Hand-Rolled UI) |
| :--- | :--- | :--- | :--- |
| `navigation-menu` | UI Primitive | `@base-ui/react`, `framer-motion`, `@tabler/icons-react` | Top floating `Navbar` desktop navigation & Product/Resources dropdowns (`Navbar.tsx`). |
| `animated-hamburger-menu` | Micro-Interaction | None | Mobile menu trigger in `Navbar` (`squeeze` or `duo` CSS animation + `aria-expanded`). |
| `sheet` | UI Primitive | `@base-ui/react`, `@tabler/icons-react` | Mobile navigation drawer (`Navbar`) + slide-over Adjust Dials panel in interactive demo (`SidepanelShowcase`). |
| `button` | UI Primitive | `@base-ui/react` | Unified `Button` primitive (`default`, `secondary`, `outline`, `ghost`, `destructive`, `loading`, `rightIconMotion="arrow"`, `asChild`) styled with OneReply specular catchlights & active press scale. |
| `button-group` | UI Primitive | `@base-ui/react` | Toolbar action clusters (e.g., `Insert + Copy + Regenerate` row in the side panel preview, Voice Studio save/reset groups). |
| `tabs` | UI Primitive | `@base-ui/react`, `framer-motion` | Sliding-indicator segmented controls (`variant="segmented"`) in the interactive demo (Scenario switcher, Style/Length/Tone dials, Side Panel Draft/Voice switch) & Dashboard/Voice views. |
| `toggle` | UI Primitive | `@base-ui/react` | `Toggle` / `ToggleGroup` for the 1-tap refinement chips (`Shorter`, `Punchier`, `Humanize`, `Witty`, etc.) and feature pills in the demo. |
| `card` | UI Primitive | `@tabler/icons-react`, `framer-motion` | Structured `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter` anatomy inside `.craft-frame > .craft-inner` surfaces across Pricing, Capabilities, and Dashboard. |
| `badge` | UI Primitive | `@base-ui/react`, `@tabler/icons-react` | Semantic status pills (`High fit`, `Creator`, `Coming Soon`, `Synced`, `Free Plan`) with `dot` / `pulseDot` support (sentence case, no all-caps kickers). |
| `marker` | UI Primitive | `framer-motion`, `@base-ui/react` | Live status dots (`variant="pulse"` for extension connection & API status, `variant="numbered"` for the 3-step workflow and onboarding steps). |
| `kbd` | UI Primitive | None | Semantic `<Kbd keys={["⌘", "↵"]} />` replacing custom `kbd.keycap` spans. |
| `accordion` | UI Primitive | `@base-ui/react`, `@tabler/icons-react` | Keyboard-accessible FAQ (`type="single"`, `variant="faq"`) replacing the hand-rolled `MicroFAQ` grid of boxes. |
| `avatar` | UI Primitive | `@base-ui/react`, `@tabler/icons-react`, `framer-motion` | X post author avatars & Clerk user avatar badges with fallback initials and presence ring. |
| `separator` | UI Primitive | None | Crisp horizontal/vertical hairline rules (`hairline-t`/`hairline-b` & section dividers). |
| `tooltip` | UI Primitive | `@base-ui/react` | Accessible keyboard shortcut & icon button hints (`Copy draft`, `Rescan post`, `Theme toggle`, `Undo/Redo`). |
| `underline-animation` | Text Animation | None | Clean animated link underlines in footer and inline nav links. |
| `text-blur-reveal` | Text Animation | `framer-motion` | Subtle hero/section reveal motion (respecting `prefers-reduced-motion`). |
| `sidebar` | UI Primitive | `@base-ui/react`, `framer-motion`, `@tabler/icons-react` | Dashboard Control Plane navigation rail (`collapsible` / `floating` mode with gliding active pill & mobile collapse). |
| `switch` | UI Primitive | `@base-ui/react` | Dashboard & Onboarding Writing Preferences toggles (`Use Voice Profile`, `Allow Emojis`, `Human Tone`, `Context Aware`, `Algo Boost`, `Soft Pitch`) replacing raw `<input type="checkbox">`. |
| `radio-group` | UI Primitive | `@base-ui/react`, `framer-motion` | Reply Approach picker (`Match post`, `Agree & add`, `Contrarian`, `Ask question`) using `variant="tile"` / `"segment"`. |
| `text-area` | UI Primitive | `@tabler/icons-react` | Voice Studio synthesized profile editor (`autoResize`) and 400-char custom rules editor (`showCount`, `maxLength={400}`). |
| `input` / `field` / `form-field` | UI Primitive | `@base-ui/react`, `@tabler/icons-react` | Structured settings inputs, manual pairing token paste/entry, onboarding steps, and form validation. |
| `progress` | UI Primitive | `@base-ui/react`, `framer-motion` | Daily generation allowance meter (`/api/usage`) and onboarding step completion bar. |
| `alert` | UI Primitive | `@tabler/icons-react` | Inline status feedback for save results, quota limit reached, extension pairing errors, and billing notices. |
| `toast` | UI Primitive | `@base-ui/react`, `@tabler/icons-react` | Floating confirmation toasts (`Inserted into reply`, `Preferences saved`, `Copied to clipboard`, `Extension synced`). |
| `dialog` | UI Primitive | `@base-ui/react`, `@tabler/icons-react` | Confirmation modal for **Delete Account & Data** (`DELETE /api/me`) and interactive modals. |
| `empty-state` | UI Primitive | `framer-motion` | Signed-out dashboard gate, unbuilt Voice Profile prompt, and API unreachable/offline state. |
| `skeleton` & `spinner` | UI Primitive | None | Async loading states while `/api/me`, `/api/usage`, `/api/preferences`, and `/api/voice` hydrate or save. |

> **Dependencies to verify in `apps/web/package.json`:** `@base-ui/react`, `@tabler/icons-react`, `framer-motion` are already listed in `apps/web/package.json`; installing Wensity components via `wensity_install` ensures `--primitive-*` CSS tokens and any missing helper styles are cleanly merged into `globals.css`.

---

## 3. Shared Design Foundation (`apps/web/src/app/`)

### A. `globals.css` & `tailwind.config.ts`
* **Import Wensity primitive tokens** (via `wensity_install`) and harmonize `--primitive-*` variables with OneReply's dark (`:root`) and light (`html.light`) tokens from `extension/sidepanel.css`:
  * **Dark (`:root`)**: `--bg: #07080b`, `--fg: #f5f5f6`, `--muted: rgba(245,245,246,0.58)` (check `>= 4.5:1` contrast per `wensity-typo.md`), `--border: rgba(255,255,255,0.08)`, `--border-strong: rgba(255,255,255,0.17)`, `--frame-bg: rgba(24,24,27,0.55)`, `--inner-bg: rgba(9,9,11,0.72)`, `--cta-bg: #f5f5f6`, `--cta-fg: #0a0a0b`, `--accent: #a5b4fc`, `--accent-strong: #818cf8`, `--good: #34d399`, `--warn: #fbbf24`.
  * **Light (`html.light`)**: `--bg: #f5f6f9`, `--fg: #0a0a0a`, `--muted: rgba(10,10,10,0.60)`, `--border: rgba(15,23,42,0.075)`, `--border-strong: rgba(15,23,42,0.15)`, `--frame-bg: rgba(246,247,250,0.85)`, `--inner-bg: rgba(255,255,255,0.92)`, `--cta-bg: #121316`, `--cta-fg: #ffffff`, `--accent: #4f46e5`, `--accent-strong: #4338ca`, `--good: #059669`, `--warn: #b45309`.
* **Adaptive Surface Math (`parth-sharma.md`)**: Add `--surface-hover: color-mix(in srgb, var(--fg) 4%, transparent)` and `--surface-active: color-mix(in srgb, var(--fg) 7%, transparent)` so hover states work in both themes with zero hardcoded hexes.
* **Typography Roles (`wensity-typo.md`)**: Define clean role classes/tokens (`text-display`, `text-title`, `text-heading`, `text-body`, `text-label`, `text-caption`), apply `text-wrap: balance` to `h1, h2, h3` and `text-wrap: pretty` to `p, li`, and enforce `tabular-nums` on counters/prices.
* **Concentric Frame Engine**: Keep `.craft-frame`, `.craft-inner` (with `1px` top specular hairline `::before`), `.frame-master` (`22px -> 19px`), `.frame-card` (`18px -> 15px`), `.frame-nav` (`16px -> 13px`), `.tile`, `.pill`, and `.grain`, ensuring every shadow and hairline works gracefully in `html.light`.

### B. `layout.tsx`, Fonts, Theme Provider & Brand Mark
* **Fonts**: Keep `Cabinet Grotesk` (display 600/700), `Satoshi` (sans 400/500/700), and `JetBrains Mono` (code/numbers 400/500) via `next/font/google` (for `JetBrains_Mono`) + self-hosted or preloaded WOFF2/metric-adjusted `@font-face` / preconnect to eliminate layout shift (`wensity-typo.md` §9).
* **ThemeProvider (`components/ThemeProvider.tsx`)**: Reads/persists `onereply-theme` (`dark` | `light` | system), toggles `.light` (and `.dark` for Wensity `dark:` Tailwind classes so both `html.light` and Tailwind `dark:` variants stay synchronized!).
* **OneReplyMark (`components/OneReplyMark.tsx`)**: Renders `docs/branding/icon.svg` cleanly inside a beveled squircle icon tile or bare geometric mark.
* **Clerk Env Handling**: Remove hardcoded `pk_test_...` fallback in `layout.tsx` or surface a crisp config warning in dev while requiring `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` for production builds.

---

## 4. Public Website Redesign Blueprint (`/`)

### Problems Being Fixed Immediately
* Eliminates the duplicate back-to-back sidepanel previews (`HeroShowcase` + `SidepanelDigitalTwin`).
* Fixes the wrong `$15/$19 Pro Operator` Annual pricing section to match the locked **Free (`$0`) / Creator (`$4.99/mo`) / Legend (`Coming Soon`)** monthly-only structure.
* Strips every eyebrow tag, gradient headline fill, italic block, and decorative mono label.
* Wires CTAs to real destinations (`/sign-up` / `/onboarding` / `#demo` / Chrome extension install guide) instead of `#demo` loops.

### Proposed Page Composition & Rhythm
1. **Floating Island Navbar (`components/Navbar.tsx`)**
   * Uses `pointer-events-none` outer shell + concentric `.craft-frame.frame-nav > .craft-inner` island.
   * **Left:** `OneReplyMark` (`icon.svg`) + `OneReply` wordmark.
   * **Center:** Wensity `NavigationMenu` (`Product` dropdown linking to Live Demo / Voice Studio / Anti-AI Linter, plus `Pricing` and `FAQ` links; `Dashboard` when signed in).
   * **Right:** `ThemeToggle` (`Sun`/`Moon` inside `.tile`), `Sign in` (`Button variant="ghost"`), `Get started` (`Button variant="default"` with `rightIconMotion="arrow"`), and `HamburgerMenu` + `Sheet` drawer on mobile.
2. **Command Hero + Horizon Showcase (`components/HeroSection.tsx`)**
   * Centered editorial statement within a subtle astronomical horizon arc (`parth-sharma.md` §4.3):
     * Display `<h1>` (`clamp(2.5rem, 5.5vw, 4.5rem)`, weight `700`, `-0.035em` tracking, no `<br>` breaks, no gradient clip): **"Your thoughts. Your voice. Better replies on X."**
     * Lead `<p>` (`65ch` measure): **"OneReply lives in your Chrome side panel. It reads the post, thread, and linked article in front of you, drafts one reply in your own writing style, and waits for your review before posting."**
     * Actions: Primary `Button` (**"Get started free"** -> `/onboarding` or `/sign-up`) + Secondary `Button variant="outline"` (**"Try interactive demo"** -> `#demo`) + inline `<Kbd keys={["⌘", "↵"]} />` hint.
     * Concise trust facts in plain text (`Free 20 drafts/day · Never auto-posts · Works on X.com`).
3. **Interactive Reply Studio (`components/ReplyStudioDemo.tsx`, `#demo`) — Replaces both `HeroShowcase` and `SidepanelDigitalTwin`**
   * **Left Column (X Conversation Context):** Realistic X post cards rendered cleanly (`Avatar`, handle, post copy, quoted tweet / link preview / image alt badge, and extracted thread context). Switch scenarios via Wensity `Tabs variant="segmented"` (e.g., *Founder pricing*, *Engineering tradeoff*, *Launch thread*).
   * **Right Column (Authentic Side Panel Frame):** Faithfully mirrors `extension/sidepanel.html` using Wensity primitives:
     * Top bar: User `Avatar` + quota `Badge` (`Free · 20 left`) + `Tabs` toggle between **Draft** and **Voice Studio** view + local dark/light preview indicator.
     * Context strip: Compact detected author + `Badge variant="success" dot` (`High fit`).
     * Optional user angle input (`Input` + quick contextual angle pills) — demonstrates both *with user thought* and *blank thought*.
     * Draft canvas: Editable `Textarea` / display with SVG character ring (`0/280`), freshness indicator, undo/redo revision history, and **1-tap Refinement `ToggleGroup`** (`Shorter`, `Punchier`, `Humanize`, `Witty`, `Question`).
     * Bottom dock: Active preset summary (`Plain · Casual · Short`), **Adjust Dials `Sheet`/Drawer** (`Tabs variant="segmented"` for `Style`, `Length`, `Tone` + `RadioGroup` for `Approach`), `Insert into reply` primary button with `<Kbd keys={["⌘", "↵"]} />` firing a `Toast`, and Wensity `CopyButton`.
     * **Built-in "Compare against generic AI" toggle (`Switch` or `Tabs`)**: Lets visitors toggle the output card between OneReply and typical AI slop (*"Fascinating perspective! It is truly a game-changer..."*) with highlighted deterministic linter catches (em dashes, praise openers, buzzwords, counter-questions) — keeping comparison inside the product rather than repeating a separate two-card comparison grid!
4. **How It Works (`components/HowItWorks.tsx`) — Open Editorial Rhythm**
   * Break the card-grid monotony (`wensity-layout.md` §3) with a clean 3-column hairlined step row (no heavy card boxes) anchored by Wensity `Marker variant="numbered"`:
     1. **Open any post on X** — Extracts main tweet, quoted context, parent thread, links, and media alt text inside Chrome.
     2. **Shape the reply in your voice** — Optionally add your point, tune tone or length, and run 1-tap refinements against your synthesized voice profile.
     3. **Press `⌘↵` to insert** — Drops the draft into X's reply composer. You edit and publish manually; OneReply never posts on your behalf.
5. **What Makes OneReply Sound Like You (`components/CapabilitiesSection.tsx`) — Asymmetric 12-Col Bento**
   * 4 high-craft `.craft-frame > .craft-inner` tiles using Wensity `Card` parts + real product UI micro-snippets (no eyebrows, no invented metrics):
     * **Span 7 — Dual-Track Voice Studio:** Explains how OneReply scans up to 40 original posts and 50 replies (weighting replies `2×` for conversational cadence) into an editable Markdown style guide + 400-char permanent rules. Visualizes an actual Markdown rule snippet (`Core Persona`, `Natural Guardrails`, `Voice Anchors`), **not** fake `98%` scores or a mic orb.
     * **Span 5 — Deterministic Anti-AI Linter:** Visualizes real `lintReply` transformations from `apps/api/src/engine.ts` / `services/ai.ts`: converting em dashes (`—`), stripping *"not just X, but Y"* and *"game-changer"*, blocking hollow praise openers, and preventing counter-questions on question posts.
     * **Span 5 — Full Conversation Context:** Shows extracted metadata chips (`Quoted tweet`, `Parent reply`, `Linked article title`, `Thread comments`) that keep drafts grounded in what was actually posted.
     * **Span 7 — Sub-Second Drafting & Human Control:** Shows the `Groq -> NVIDIA` failover flow, `⌘↵` composer paste injection, undo/redo revision history, and strict manual-publish guarantee.
6. **Pricing (`components/PricingSection.tsx`, `#pricing`) — Locked Nov 22, 2026 Decision**
   * Heading: **"Simple monthly pricing"** + subcopy **"Start free on X. Upgrade when you reply every day."** (no annual/monthly toggle, no trial badge).
   * Clean 3-column grid (`Card` inside `.craft-frame`), equal alignment:
     * **Free — `$0 / month`**:
       * Positioning: For getting started with contextual X replies.
       * Features: 20 reply drafts per day (resets midnight UTC), Chrome side panel with `⌘↵` insertion, thread/quote/link context extraction, deterministic anti-AI linter, starter voice calibration.
       * CTA: `Button variant="outline"` (**"Start for free"** -> `/sign-up`).
     * **Creator — `$4.99 / month`** *(Highlighted with subtle indigo top specular glow + Wensity `Badge variant="brand"` `Recommended`)*:
       * Positioning: For individual X creators who want replies that sound unmistakably like them.
       * Features: Higher daily draft allowance (`500 drafts/day`), full Voice Studio profile synthesis & custom rules, 1-tap draft refinements, priority Groq/NVIDIA inference, synced preferences across web & extension.
       * CTA: `Button variant="default"` (**"Choose Creator"** -> `/dashboard?tab=billing` or `/sign-up?plan=creator`).
     * **Legend — `Coming Soon`** *(Muted frame, disabled CTA)*:
       * Positioning: Future tier for high-usage individual creators (not a team/enterprise plan).
       * Potential future capabilities clearly labeled as upcoming: higher generation limits, multiple personal voice profiles, advanced personalization.
       * CTA: `Button variant="ghost" disabled` (**"Coming soon"**).
7. **Trust & Questions (`components/FaqSection.tsx`, `#faq`)**
   * Uses Wensity `Accordion` (`type="single"`, `variant="faq"`) covering real factual answers: manual posting only, what data is read on X vs stored in D1 (no full tweet archive stored), how Voice Studio scanning works locally until synthesized, Clerk + 90-day extension pairing, daily reset at midnight UTC, and account/data deletion.
8. **Final CTA & Footer (`components/CtaBanner.tsx`, `components/Footer.tsx`)**
   * Focused closing `.craft-frame.frame-master` horizon callout + grounded `Footer` with `OneReplyMark`, `Marker variant="status"` (`All systems operational`), Wensity `UnderlineAnimation` links (`Product`, `Pricing`, `Dashboard`, `Privacy`, `Terms`, `Support`), and clean copyright.
   * **Note on `BottomDock`:** Either retire `BottomDock.tsx` (if sticky navbar already keeps CTAs accessible) or convert it into a subtle `pointer-events-none` mobile-safe action pill that hides when the hero or footer is in view so it never collides with page content.

---

## 5. Auth, Onboarding & Dashboard Control Plane Blueprint

### A. Dedicated Auth & Legal/Utility Routes
* `/sign-in/[[...sign-in]]/page.tsx` & `/sign-up/[[...sign-up]]/page.tsx`: Clerk `<SignIn />` / `<SignUp />` themed cleanly inside `.craft-frame` containers with `AuroraShaderBackground` so authentication feels native to OneReply.
* `/privacy/page.tsx` & `/terms/page.tsx`: Plain, accurate documentation of Chrome extension permissions (`activeTab`, `sidePanel`, `storage`, `x.com` host access), D1 storage scope (preferences, voice profile, daily usage counts—not raw tweet feeds), and `DELETE /api/me` deletion rights.
* `not-found.tsx`, `error.tsx`, `loading.tsx`: Clean craft-framed states using Wensity `EmptyState`, `Alert`, and `Skeleton`.

### B. Resumable Onboarding Journey (`/onboarding`)
Guided 6-step flow using Wensity `Progress`, `Tabs`/`RadioGroup`, `Switch`, `Textarea`, `Marker`, and `EmptyState` (every step skippable & resumable):
1. **Welcome** — Value reminder (human-controlled, zero auto-posting) + Clerk account confirmation.
2. **Writing Preferences** — Pick initial `Style`, `Length`, `Tone`, `Approach`, and `Emojis` (saved to `PUT /api/preferences`).
3. **Voice Calibration** — Clear guide on opening X Profile Posts/Replies in Chrome to scan samples via the extension, OR entering initial custom guidance / pasting sample replies to synthesize via `POST /api/voice/analyze`.
4. **Review Voice Signature** — Inspect and edit `profileMarkdown` + `customGuidance` (saved to `PUT /api/voice`).
5. **Install & Pair Extension** — Live `postMessage` detector (`CHECK_ONEREPLY_EXTENSION` -> `ONEREPLY_AUTH_SYNC_ACK`) showing paired status in real time, plus manual token fallback via `CopyButton`.
6. **First Reply Check** — Quick checklist + shortcut reminder (`⌘↵`) + link to open X or proceed to `/dashboard`.

### C. Control Plane Dashboard (`/dashboard`)
Built on Wensity **`Sidebar`** (`collapsible` on desktop + `Sheet` on mobile) + **`Avatar`** + **`Card`** inside `.craft-frame`, strictly connected to real APIs (`GET /api/me`, `DELETE /api/me`, `GET /api/usage`, `GET/PUT /api/preferences`, `GET/PUT /api/voice`, `POST /api/auth/extension-token`) using a unified auth token helper (`effectiveToken` / `getToken()`). Signed-out visitors see a clean Wensity `EmptyState` prompting sign-in rather than mocked tabs.

1. **Overview (`?tab=overview`)**:
   - Account greeting + active plan `Badge` (`Free` / `Creator`) + Clerk identity.
   - **Daily Allowance Card**: Wensity `Progress` bar showing real `generationCount / limit` and `remaining`, plus UTC midnight reset note (`GET /api/usage`).
   - **Active Voice Profile Summary**: Honest state (`Configured` vs `Not built yet` `EmptyState`) with quick link to Voice Studio.
   - **Chrome Extension Connection Card**: Live `Marker variant="pulse"` status (`Connected` vs `Waiting for extension tab`), one-click `Pair Extension` sync, and collapsible manual token `CopyButton`.
   - **Quick Actions**: Link to Preferences, Voice Studio, Onboarding, and Upgrade to Creator (`$4.99/mo`) when on Free.
2. **Voice Studio (`?tab=voice`)**:
   - **Voice Signature Editor**: Wensity `Textarea` (`autoResize`) bound to `profileMarkdown`, plus formatted Markdown preview toggle (`Preview` / `Edit` via Wensity `Tabs`) and `CopyButton`.
   - **Custom Instructions & Avoid-List**: Wensity `Textarea` (`showCount`, `maxLength={400}`) bound to `customGuidance`, optionally paired with `MultiSelectTokenPills` for banned phrases/words.
   - **Extension Scanning Guide**: Honest status note explaining that X sample scanning happens inside the Chrome Side Panel Voice Studio (no fake `40 / 50 / 98%` counters).
   - `Button` (`loading` state) + `Alert`/`Toast` feedback on `PUT /api/voice`.
3. **Writing Preferences (`?tab=preferences`)**:
   - Full parity with `extension/sidepanel.html` Adjust sheet & `PUT /api/preferences`:
     - **Style**: `Tabs variant="segmented"` (`Plain`, `Sharp`, `Expert`).
     - **Length**: `Tabs variant="segmented"` (`Short`, `Medium`, `Long` -> `"Full"`).
     - **Tone**: `Tabs variant="segmented"` (`Casual` -> `"Friendly"`, `Warm` -> `"Empathetic"`, `Witty`, `Direct` -> `"Bold"`).
     - **Approach**: `RadioGroup variant="tile"` (`Match post`, `Agree & add`, `Contrarian`, `Ask question`).
     - **Behavior Switches** (`Switch` rows): `Allow conversational emojis`, `Human tone (strict anti-AI cadence)`, `Thread context awareness`, `Algo boost`, `Soft pitch`.
   - Note: `useMyVoice` toggle state syncs cleanly so dashboard & extension defaults match.
4. **Billing (`?tab=billing`)**:
   - Displays current plan (`Free` or `Creator`) and daily draft quota (`20/day` vs `500/day`) fetched from `/api/usage`.
   - Presents the **Creator ($4.99/month)** upgrade card and **Legend (Coming Soon)** card cleanly, wired for future Dodo Payments checkout without faking an active payment processor.
5. **Account & Privacy (`?tab=account`)**:
   - Clerk profile/email & security summary + sign-out access.
   - Data privacy summary (what D1 stores vs what stays local in Chrome).
   - **Connected Extension Session**: Re-sync button + token refresh info (90-day HMAC token lifecycle).
   - **Danger Zone**: **"Delete account and data"** `Button variant="destructive"` opening a Wensity `Dialog` confirmation that invokes `DELETE /api/me`, clears local extension token message if paired, and redirects cleanly.

---

## 6. Cross-Surface Gaps & Fixes to Coordinate During Implementation

While the UI work centers on `apps/web/`, inspecting the full stack revealed five concrete integration mismatches to align during Stage 3–5 (never silently breaking the extension):
1. **Refinement Action Enum Mismatch:** `extension/sidepanel.html` (`direct`, `humor`, `lessPromo`, `assertive`) currently sends values rejected by `apps/api/src/routes/refine.ts` (`punchier`, `witty`, `softer_pitch`, `bolder`). Map or alias both sets cleanly when touching backend/integration.
2. **Plan Naming Alignment (`creator` vs `pro`):** `schema.sql` and `usage.ts` check `'free' | 'pro'`, whereas launch pricing locks **Free**, **Creator ($4.99/mo)**, and **Legend (Coming Soon)**. Support `'creator'` alongside `'pro'` cleanly in API types/usage responses and prepare optional billing columns for Dodo Payments.
3. **Extension Web Origin Config:** `extension/sidepanel.js` hardcodes `http://localhost:3000/dashboard`; make this build-configurable (`__WEB_BASE_URL__`) alongside `__API_BASE_URL__` before production launch.
4. **Security Hardening (`docs/doc/weaknesses-and-risks.md`):** Address critical backend items before production deployment (remove `"onereply_ext_default_secret_fallback"`, replace `"*"` CORS fallback with strict allowlist, make `daily_usage` check+increment atomic, remove hardcoded `pk_test_...` Clerk fallback).
5. **Tone Label Consistency:** Standardize bidirectional mapping between backend values (`Friendly`, `Empathetic`, `Witty`, `Bold`) and UI labels (`Casual`, `Warm`, `Witty`, `Direct`).

---

## 7. Phased Execution Plan

1. **Step 1 — Install Wensity Free Primitives & Build Foundation (`apps/web/`):**
   - Run `wensity_plan_install` + `wensity_install` for core primitives (`button`, `tabs`, `card`, `badge`, `marker`, `kbd`, `accordion`, `alert`, `toast`, `dialog`, `sheet`, `switch`, `radio-group`, `text-area`, `input`, `field`, `sidebar`, `progress`, `empty-state`, `skeleton`, `spinner`, `avatar`, `separator`, `tooltip`, `navigation-menu`, `animated-hamburger-menu`, `underline-animation`, `toggle`, `text-blur-reveal`).
   - Harmonize injected `--primitive-*` tokens in `globals.css` with OneReply dark/light variables (`sidepanel.css`), set up `ThemeProvider` + `ThemeToggle`, `OneReplyMark` (`icon.svg`), and `next/font`/metric-stable typography.
2. **Step 2 — Redesign Public Landing Page (`/`):**
   - Replace `Navbar`, `Hero` + single `ReplyStudioDemo`, `HowItWorks`, `CapabilitiesSection`, locked `PricingSection` (Free `$0`, Creator `$4.99/mo`, Legend `Coming Soon`), `FaqSection`, and `Footer`.
   - Verify both Dark and Light themes at `320px`, `390px`, `768px`, `1440px`.
3. **Step 3 — Build Auth & Dashboard Control Plane (`/sign-in`, `/sign-up`, `/dashboard`):**
   - Build branded Clerk pages and the 5-section `Sidebar` Control Plane wired to `/api/me`, `/api/usage`, `/api/preferences`, `/api/voice`, `/api/auth/extension-token`, and `DELETE /api/me`.
4. **Step 4 — Build Onboarding, Legal & Resilience Routes (`/onboarding`, `/privacy`, `/terms`, `not-found`, `error`, `loading`):**
   - Complete the 6-step resumable onboarding & live extension pairing flow.
5. **Step 5 — Integration Hardening & Full Verification:**
   - Run `pnpm build`, TypeScript checks, contrast/a11y/keyboard checks, theme verification, and API/extension pairing tests.

---

## 8. Implementation Record & Deferred Enhancements Queue (Updated 2026-11-25)

### A. Completed in Pass 1 (`apps/web/`)
All items below are implemented and verified with `pnpm exec tsc --noEmit && pnpm build` (Next.js `15.5.29`, 8/8 routes building cleanly with exit code `0`) and headless Chrome visual checks on `/`:

1. **Design Foundation, Theme Parity & Tokens:**
   - Replaced the `WENSITY_REPLACEMENT_PLAN` token gaps by installing **Free** Wensity UI primitives (`apps/web/src/components/wensity/`) and removing Tailwind v4-only `@theme inline` blocks in `apps/web/src/app/globals.css`.
   - Unified dark (`:root, html.dark`, `#07080b`) and light (`html.light`, `#f5f6f9`) variables, defined missing `--font-sans` (`Satoshi`), `--font-display` (`Cabinet Grotesk`), `--border`, `--border-strong`, `--muted-foreground`, `--muted-strong`, `--faint`, and fixed surface vs text `--muted` collisions in `globals.css` and `tailwind.config.ts`.
   - Fixed concentric border radii (`--primitive-radius-control: 0.75rem`, `--primitive-radius-item: 0.5rem`), flattened chunky 3D button bevels (`--surface-depth: 0 0 #0000`), made toast surfaces opaque (`color-mix(...)`), and raised `--primitive-surface-hover` (`12%` dark / `8%` light) so Wensity `GlideHighlight` hover indicators are clearly visible across tabs and nav triggers.
   - Created `apps/web/src/components/OneReplyMark.tsx` (using `docs/branding/icon.svg`), `ThemeProvider.tsx` (with `<ToastList placement="top-right" className="top-20" />`), and `ThemeToggle.tsx`, and updated `apps/web/src/app/layout.tsx` (`JetBrains_Mono` via `next/font/google`, pre-hydration theme script).

2. **Landing Page (`apps/web/src/app/page.tsx`) & Section Components:**
   - `Navbar.tsx`: Floating `.craft-frame.frame-nav` header with Wensity `NavigationMenu` hover panels (`Product`, `Resources`), horizontal `GlideHighlight`, `ThemeToggle`, Clerk auth actions, and mobile `HamburgerMenu` + `Sheet`.
   - `HeroSection.tsx`: Tightened above-the-fold headline (`Real X replies, drafted beside your feed.`), plain 1-line description, flat CTAs (`Add to Chrome`, `See it work`), and `Kbd` (`⌘ + ↵`) shortcut hint.
   - `ReplyStudioDemo.tsx`: Unified interactive Chrome Browser + Docked Side Panel showcase (`#demo`) combining an interactive `x.com` thread post + reply composer on the left with a faithful Chrome Side Panel twin (`Draft | Voice`, editable note, `Tone` & `Length` Wensity segmented `Tabs`, refinement chips, `CopyButton`, and `Insert into X` + live toast).
   - `HowItWorks.tsx`: 3-column architectural hairline workflow using Wensity `Marker` (`variant="numbered"`).
   - `CapabilitiesSection.tsx`: 12-column asymmetric `.craft-frame` grid with concise user-facing copy (internal provider/pipeline details removed).
   - `PricingSection.tsx`: Locked monthly pricing tiers — **Free (`$0/month`)**, **Creator (`$4.99/month`, primary recommended)**, and **Legend (`Coming Soon`, disabled)**.
   - `FaqSection.tsx`, `CtaBanner.tsx`, and `Footer.tsx`: Wensity `Accordion` FAQ, closing horizon frame CTA, and footer with `Marker` status and `UnderlineAnimation` links.

3. **Dashboard, Auth, Onboarding & Supporting Routes:**
   - Rebuilt `apps/web/src/app/dashboard/page.tsx` with Wensity `Tabs` (`Overview`, `Voice Studio`, `Reply Dials`, `Plan & Billing`), `Card`, `Progress`, `Badge`, `Textarea`, `RadioGroup`, `Switch`, `CopyButton`, `Skeleton`, `Alert`, and toast notifications wired to `/api/auth/extension-token`, `/api/usage`, `/api/preferences`, `/api/voice`, and Chrome `postMessage` pairing (retired `VoiceAuroraWave` mic orb and hardcoded fake counters).
   - Created `/sign-in/[[...sign-in]]`, `/sign-up/[[...sign-up]]`, `/onboarding` (3-step pairing checklist), `/privacy`, `/terms`, `not-found.tsx`, `error.tsx`, and `loading.tsx`.

### B. Deferred Enhancements for Pass 2 (To Do Later)
Per user direction ("many enhancements still there, we will do it later"), the following items remain queued for the next UI & integration pass:

1. **Above-the-Fold Demo Compactness & Mobile/Light QA:**
   - Further compact vertical height in `ReplyStudioDemo.tsx` so `Insert into X` also fits cleanly on shorter `1280×800` laptop screens without scrolling, and add interactive "typing/streaming" draft animation feedback when editing the note or clicking `Tone`/`Length`.
   - Full visual screenshot verification across Light mode (`html.light`), `390px` mobile drawer, `/dashboard`, `/sign-in`, `/onboarding`, `/privacy`, and `/terms`.
2. **Dashboard Control Plane Expansion (`/dashboard`):**
   - Upgrade from horizontal `Tabs` to the persistent responsive Wensity `Sidebar` shell planned in Section 5C.
   - Add the **Account & Privacy** tab with Clerk security info and **Danger Zone (`DELETE /api/me`)** confirmation `Dialog` + redirect.
   - Add Markdown **Preview / Edit** split and interactive Avoid-List tag chips (`MultiSelectTokenPills`) synced with `customGuidance` inside Voice Studio.
   - Wire live **Dodo Payments** checkout session creation + portal link on the Creator (`$4.99/mo`) billing card and `PricingSection.tsx`.
3. **Interactive 6-Step Onboarding Wizard (`/onboarding`):**
   - Expand the current 3-step guide into the full stateful onboarding flow (interactive dials `PUT /api/preferences`, sample paste calibration via `POST /api/voice/analyze`, Voice Signature review `PUT /api/voice`, and live extension token pairing status check).
4. **Backend & Extension Integration Alignment (Section 6):**
   - Reconcile `refine` action enums between `extension/sidepanel.html` and `apps/api/src/routes/refine.ts`.
   - Standardize `'creator'` vs `'pro'` plan handling in `schema.sql` / `usage.ts` and bidirectional tone label mapping.
   - Make `ONEREPLY_WEB_ORIGIN` build-configurable in `extension/sidepanel.js` and finish security hardening (`docs/doc/weaknesses-and-risks.md`).
