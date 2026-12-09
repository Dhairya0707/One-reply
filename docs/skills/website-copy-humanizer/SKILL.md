---
name: website-copy-humanizer
description: >-
  Audit an entire website codebase or text for AI-generated copywriting patterns
  and rewrite them into natural, human-sounding copy. Combines Wikipedia's "Signs
  of AI writing" tells (em dashes, en dashes, curly quotes, negative
  parallelisms, forced triads, stock AI buzzwords, chatbot residue), STE80
  plain-structure rules (active voice, one idea per sentence, simple verbs), and
  human voice/soul—all inside an audit-first, page-by-page workflow that safely
  updates website files without breaking code or markup.
---

# Website Copy Humanizer

Audit AI-generated website copy and prose, propose clean replacements, and rewrite text so it reads like a real person wrote it. Keep every fact intact, add voice where appropriate, and never break code, markup, or URLs.

## Modes

Choose the mode that fits the request:
- **Website Audit-First (default for codebases):** Run Phases 1–4 below. Scan all pages/components first, present a page-by-page report with suggested rewrites, and apply edits only after confirmation (unless the user asked to auto-fix everything).
- **Direct Rewrite (pasted text / single file):** Apply Pass 1 (AI tells) + Pass 2 (Plain structure & voice), then return the rewritten text and a short summary of changes.
- **Light Touch:** Fix punctuation/formatting tells (em dashes, curly quotes, bold-label lists, buzzwords) and overly long sentences (>30 words) while leaving existing phrasing mostly intact.

---

## Scope: What to Scan vs. Ignore (Websites)

**Scan user-facing copy across:**
- Pages and routes (`app/`, `pages/`, `src/pages/`, `routes/`, `views/`)
- UI components (`components/`, `src/components/`, `sections/`, `blocks/`)
- Layouts, SEO metadata, OpenGraph tags, `title`, `description`, `alt`, `aria-label`, `placeholder`
- Content and data files (`content/`, `data/`, `locales/`, `i18n/`, `*.md`, `*.mdx`, `*.json`, `*.yaml`)

**Ignore (never flag or edit):**
- `node_modules/`, `.next/`, `dist/`, `build/`, `.git/`, lockfiles
- Code syntax using `--`: CSS custom properties (`--primary`), CLI flags (`--save`), decrement operators (`i--`), HTML comments (`<!-- ... -->`)
- URLs, slugs, file paths, SVG `d=` paths, regexes, identifiers, and object keys
- Quoted user testimonials or legal/compliance text (flag for review; do not rewrite silently)

---

## Phase 1: Full-Site Audit (Read-Only)

### 1.1 Mechanical & Typography Scan
Search across website source files (excluding ignored paths) for:
- **Em dashes & en dashes:** `—`, `–`, `&mdash;`, `&ndash;`, `&#8212;`, `&#8211;`, `\u2014`, `\u2013`
- **Prose double-hyphens:** ` -- ` inside strings or copy (not CSS/CLI/comments)
- **Curly quotes:** `“`, `”`, `‘`, `’` inside JSX/HTML/Markdown copy
- **Decorative emojis:** Emojis placed mechanically at the start of headings or bullet points

### 1.2 Pass 1 — AI Writing Tells
Flag these patterns across hero copy, subheadings, feature cards, about pages, pricing, FAQs, footers, CTAs, and metadata:

| # | Tell | Watch For | Fix |
| --- | --- | --- | --- |
| 1 | **Em / en dash overuse** | "Built for teams — designed for speed." | Use a period, comma, colon, or parentheses. |
| 2 | **Not X, but Y** *(Negative parallelism)* | "It's not just a tool—it's a partner.", "No setup. No config." | State what the thing actually does. Keep a contrast only if the reader truly believes X. |
| 3 | **Forced triads** *(Rule of three)* | "Fast, reliable, and scalable.", three parallel buzzwords | Keep three only if the meaning genuinely has three distinct parts; otherwise cut filler. |
| 4 | **Stock AI buzzwords** | *delve, leverage, elevate, seamless, unlock, empower, streamline, supercharge, harness, cutting-edge, next-generation, game-changer, robust, crucial, pivotal, showcase, underscore, tapestry, testament, landscape, additionally, utilize, intricate, vibrant* | Replace with plain, concrete words describing the actual feature or outcome. |
| 5 | **Inflated significance & sales fluff** | "a pivotal moment", "lasting legacy", "groundbreaking", "stunning", "world-class", "nestled in the heart of" | State the concrete fact or capability. Cut hype. |
| 6 | **Shallow `-ing` riders** | "...delivering seamless experiences, empowering teams to..." | Split into a clear sentence or drop the unsupported claim. |
| 7 | **Copula avoidance** | "serves as", "stands as", "boasts", "features" instead of *is / are / has* | Use *is*, *are*, *has*. |
| 8 | **One-line closers & generic CTAs** | "That's the real win.", "The future starts here.", "Ready to transform your workflow?" | End on the last concrete fact or give a specific next step ("Start a 14-day trial"). |
| 9 | **Staged run-ups & filler** | "Let's dive in", "At its core", "In order to", "Due to the fact that", "At this point in time" | Cut the throat-clearing. Start with the point; use *To*, *Because*, *Now*. |
| 10 | **Vague attributions** | "Experts argue", "Industry reports", "Observers note" | Name the real source or cut the claim. Never invent a source. |
| 11 | **False ranges** | "From startups to enterprises, from ideation to execution" | List the actual things covered without fake "from X to Y" framing. |
| 12 | **Inline bold-label lists** | `- **Speed:** Loads fast.` on every bullet or card | Remove the bold label wrapper or turn the list into natural prose. |
| 13 | **Title Case in headings** | Capitalizing Every Word In Every Subheading | Use sentence case unless the brand explicitly uses Title Case. |
| 14 | **Chatbot & draft residue** | "Great question!", "I hope this helps", "Let me know", "as of my last update", "the table below" | Delete outright. |
| 15 | **Synonym cycling & stacked hedges** | Rotating *tool / platform / solution / catalyst* for one noun; "could potentially possibly" | Pick one clear term per thing. Keep at most one honest qualifier (*may*, *can*). |

---

## Pass 2: Plain Structure & Human Voice

Removing AI tells leaves sterile text if every sentence still has the same robotic rhythm. Rebuild flagged copy using both **STE80 structure** and **human voice**:

### Structure Rules (STE80)
- **One idea per sentence.** Two linked facts can share a sentence with *and* or *because*; split 3-idea run-ons.
- **Keep sentences crisp.** Target under 20–25 words, but vary sentence length naturally (a row of 8-word sentences also sounds robotic).
- **Active voice & simple tenses.** Name who acts (*"The API validates the token"* instead of *"The token is validated"*). Use present, past, *will*, or imperative.
- **Put the action in the verb.** *"Decide"*, not *"make a decision"*. Break 4+ noun stacks with *of* or *for*.
- **No semicolons** in UI/marketing copy.

### Adding Human Voice (When Writing Brand, Blog, or Landing Copy)
- **Be specific instead of grand:** *"Loads dashboards in under 400ms"* beats *"Delivers a blazing-fast, seamless experience."*
- **Vary rhythm:** Mix short punchy lines with longer explanatory sentences.
- **Allow real perspective:** For founder notes, blogs, or about pages, keep honest opinions, plain admissions, and natural asides instead of press-release neutrality.

### Fidelity Rules (Non-Negotiable)
- **Keep every fact, number, date, name, and degree of certainty exact.** (`40+` stays `40+`; `might fail` becomes `can fail`, never `fails`.)
- **Add nothing.** Do not invent metrics, customer quotes, or features.
- **Never alter:** code, commands, paths, URLs, identifiers, error messages, quotes, product names, numbers, or versions.

---

## Phase 2: Present the Audit & Suggestions

Before editing any files, output a structured report:

1. **Audit Summary**
   - Total files scanned vs. files with issues
   - Counts by category (Em/en dashes, AI buzzwords, Negative parallelisms, Forced triads, Curly quotes, etc.)
2. **Page-by-Page / File-by-File Suggestions**
   Group by route/page or file. For each finding, list:
   - **Location:** `path/to/file.tsx:line`
   - **Issue:** Pattern name (e.g., `Em dash`, `Not X but Y`, `AI buzzword`)
   - **Current:** Exact copy snippet
   - **Suggested:** Clean, human replacement preserving variables (`{count}`, `${name}`) and tone
3. **Confirmation Prompt**
   Ask the user whether to:
   - Apply all suggested edits
   - Apply only specific categories (e.g., em dashes and curly quotes only)
   - Adjust specific rewrites first

---

## Phase 3: Apply Approved Edits Safely

1. **Edit copy strings only.** Preserve JSX/HTML tags, component props, `className`s, links, interpolation (`{var}`), and quote escaping (`&apos;`, `\"`).
2. **Vary punctuation.** Do not replace every em dash with the exact same mark; mix periods, commas, colons, and parentheses naturally.

---

## Phase 4: Verify

1. **Re-scan for leftovers:** Re-run the Phase 1.1 search (`—`, `–`, `&mdash;`, `&ndash;`, curly quotes) across edited directories and confirm zero unintended matches remain.
2. **Run project checks:** Run available lint, typecheck, or build commands (e.g., `npm run lint`, `npx tsc --noEmit`, `npm run build`) to confirm no broken JSX/HTML strings or syntax errors.
3. **Summarize:** Report updated files, total items cleaned, and verification results.
