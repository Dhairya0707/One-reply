# OneReply — Product Overview

## What is OneReply?

**OneReply is an AI writing assistant for X (Twitter) that drafts replies in your voice.**

It's a Chrome side panel that sits next to your X feed, reads the post you're replying to, and helps you write a thoughtful reply that actually sounds like you — not like generic AI.

---

## The Core Problem

When you reply on X, you face a choice:
1. **Write yourself** — takes time, and you might not say it perfectly
2. **Use ChatGPT** — open a tab, copy the post, explain the context, write a prompt, copy the reply back — 5 steps, lost context, sounds generic
3. **Stay silent** — miss the conversation

Generic AI replies are obvious. They use phrases like "Spot on!", "game-changer", "couldn't agree more" — things nobody actually says.

---

## How OneReply Works

### Three simple steps:

1. **Read the post**
   - Open the side panel on any X thread
   - OneReply brings the post, quoted tweet, shared link, and nearby replies into context
   - No tab switching

2. **Shape the angle**
   - Type a rough thought (even one sentence)
   - Pick a tone: short, builder perspective, technical, etc.
   - Or use Voice Studio to save your style rules once

3. **Insert into X**
   - Review the clean draft in the side panel
   - Click to insert it into the X reply composer in one click
   - You review and hit send

**Total time: ~2 minutes. Zero tab switching.**

---

## Key Features

### Voice Studio
- Write your style rules once: "Lead with one concrete observation. Never use 'Great post!' or 'Spot on'"
- Paste real posts or describe your voice
- Every draft follows your rules automatically
- Your voice is stored in your account; you control it

### Clean Output (Anti-AI Linting)
- Catches empty praise openers ("Spot on!", "Couldn't agree more")
- Removes stiff filler ("This is such a game-changer")
- Removes robotic phrasing before you post
- Output is readable and direct

### Thread Context
- Reads the post, quoted content, shared links
- Considers up to 5 nearby replies
- Writes replies that fit the actual conversation, not a vacuum

### Fast Workflow
- Chrome side panel — no leaving X
- Keyboard shortcuts: Cmd+Enter (Mac) or Ctrl+Enter (Windows/Linux) to insert
- Undo/redo: Cmd/Ctrl+Z, Shift+Cmd/Ctrl+Z

### No Auto-Posting
- **You always review before posting**
- OneReply drafts and inserts text into the reply box
- You choose whether to send it, edit it, or delete it
- Never posts on your behalf

---

## OneReply vs. ChatGPT

### ChatGPT workflow (5 steps):
1. Copy the post
2. Open ChatGPT in a new tab
3. Explain the context
4. Write your prompt
5. Copy the reply back and edit

**Time: ~3–5 minutes. Generic output. Lost context.**

### OneReply workflow (2 steps):
1. Type your thought
2. Generate and insert

**Time: ~1–2 minutes. Your voice. Full context. You review before posting.**

**Key difference:** "People reply back to people." OneReply sounds like you, not like a bot.

---

## Pricing

### Free Plan
- **20 generations per UTC day**
- Voice Studio access
- Full features

### Creator Plan ($4.99/month)
- **Unlimited generations**
- Everything in Free
- Cancel anytime

### Legend Plan (Coming Soon)
- Higher tier for future expansion

---

## Technical Architecture

### Three surfaces:

| Surface | Tech | Purpose |
|---------|------|---------|
| **Chrome Extension** | Manifest V3 (side panel + content script) | Daily workspace; reads X thread context, drafts replies inline |
| **Web Dashboard** | Next.js 16.5 + Clerk + Tailwind + Base UI | Landing, control plane, voice studio, preferences, billing |
| **API** | Hono on Cloudflare Workers + D1 SQLite | Generation (Groq → NVIDIA failover), voice profiles, usage quotas, auth |

### Generation Flow:
1. Extension reads X post and context
2. User types rough thought + tone/rules
3. API assembles prompt, calls Groq (primary) or NVIDIA (fallback)
4. Anti-AI linter filters generic phrasing
5. Draft returned to extension
6. User reviews and inserts into X reply box

### Authentication:
- Clerk for account management
- 90-day long-lived extension tokens (HMAC-SHA256)
- Per-user/per-day usage quotas in D1

---

## Who it's For

- **X builders** who reply thoughtfully and want to stay on X without tab-switching
- **Founders, makers, developers** who write in their own voice
- **Anyone tired of generic AI output** that ruins your personal brand

---

## Privacy & Data

- The extension reads the active X post and thread context
- Prompt content is sent to Groq or NVIDIA for generation
- **You always review before posting** — no auto-posting
- Voice profiles are stored in your account
- See the privacy documentation for details on storage and deletion

---

## What Makes OneReply Different

### vs. ChatGPT:
- No tab-switching
- Full thread context
- Stays in your voice (Voice Studio)
- Anti-AI linting built in
- Faster workflow

### vs. Generic Browser Extensions:
- Actually cleans up generic phrasing
- Remembers your voice
- Reads multiple context sources (quoted tweets, links, replies)
- Keyboard shortcuts for speed

### vs. Auto-Posting Bots:
- **You always decide to post**
- Draft-and-insert, not auto-send
- Respects your agency on X

---

## Quick Stats

- **Extension tests:** 47/47 passing
- **API tests:** 38/38 passing
- **Target daily use:** Open side panel → reply in <2 minutes
- **Free tier:** 20 drafts/day
- **Paid tier:** Unlimited, $4.99/month

---

## Getting Started

1. **Install** OneReply from the Chrome Web Store
2. **Sign up** with your email via Clerk
3. **(Optional) Set up Voice Studio** with your style rules or paste real posts
4. **Open an X post** in the app — the side panel appears
5. **Type your thought** and generate a draft
6. **Review** and insert into X
7. **Post** when you're ready

---

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| Cmd/Ctrl + Enter | Insert draft into X reply box |
| Cmd/Ctrl + Z | Undo draft revision |
| Shift + Cmd/Ctrl + Z or Ctrl + Y | Redo draft revision |
| Enter (in angle field) | Apply angle/tone |
| Shift + Enter (in angle field) | Add a line |

---

## FAQ

**Q: How does OneReply match my voice?**
A: You save a voice profile in Voice Studio with your style rules or real posts. OneReply uses that profile to shape every draft.

**Q: Does OneReply auto-post?**
A: No. It drafts and inserts into the reply box. You review and choose to post.

**Q: What data is used?**
A: The extension reads the post, thread context, quotes, and links. The prompt is sent to Groq (or NVIDIA as fallback). See privacy docs for storage details.

**Q: How many free drafts do I get?**
A: 20 per UTC day on the free plan.

**Q: Can I upgrade or cancel?**
A: Yes. Upgrade to Creator ($4.99/month) from the Dashboard. Cancel anytime in the Billing Portal.

---

## Status & Roadmap

- **Current:** Release candidate (Dec 2026)
- **Completed:** Core generation, voice studio, usage quotas, Dodo billing integration, extension & API tests
- **In progress:** Production environment setup, provider reconciliation, accessibility/mobile testing
- **Deferred:** Admin panel, central allowance controls, blog content

---

## Support

- **Email:** contact via dashboard (email-only for now)
- **Privacy & Policy:** See onereply.app (pre-launch, noindex)
- **Feedback:** Collected through dashboard preferences

