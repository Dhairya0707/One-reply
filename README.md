# OneReply

An AI writing assistant for X (Twitter) that sits in your Chrome side panel, reads the full thread context, and drafts replies in your own voice — **with zero auto-posting**.

You type a rough thought, OneReply shapes the reply using your saved voice rules and filters out generic AI clichés, and inserts it into the X composer in one click. You always review before posting.

---

## Architecture

OneReply is organized as a multi-surface repository:

| Surface | Path | Tech Stack | Purpose |
| :--- | :--- | :--- | :--- |
| **Chrome Extension** | `extension/` | Manifest V3, Vanilla JS, Side Panel API | Daily workspace on X; extracts thread context, drafts and inserts replies |
| **API** | `apps/api/` | Hono, Cloudflare Workers, D1 (SQLite) | Prompt assembly, LLM generation (Groq → NVIDIA failover), anti-AI linting, quotas, auth |
| **Web Dashboard** | `apps/web/` | Next.js, Clerk, Tailwind CSS | Landing page, Voice Studio, account preferences, billing |
| **Admin App** | `apps/admin/` | Web dashboard | Internal administration surface |

### Generation Flow

1. The Chrome extension reads the active X post, quoted tweet, shared links, and nearby replies.
2. The user enters a rough angle/thought and selects a tone or saved Voice Studio rules.
3. The Cloudflare Workers API assembles the prompt and calls **Groq** (with **NVIDIA** failover).
4. An **anti-AI linter** removes empty praise openers and stiff filler before returning the draft.
5. The draft is returned to the side panel and inserted into the X reply box on click (or `Cmd/Ctrl + Enter`).

---

## Key Features

- **Voice Studio** — Define your writing rules once (or paste sample posts) and apply them to every draft automatically.
- **Anti-AI Linting** — Strips generic phrasing (`"Spot on!"`, `"game-changer"`, `"couldn't agree more"`) so replies sound human.
- **Full Thread Context** — Reads the target post, quoted content, shared links, and up to 5 nearby replies with no tab switching.
- **Human-in-the-Loop** — Never auto-posts; you always review, edit, and hit send yourself.
- **Auth & Quotas** — Clerk authentication with HMAC-SHA256 long-lived extension tokens and per-user daily usage limits backed by Cloudflare D1.
- **Billing Integration** — Free tier (20 generations/UTC day) and Creator tier via Dodo Payments.

---

## Repository Structure

```text
One-reply-dm/
├── apps/
│   ├── api/          # Hono API on Cloudflare Workers + D1 SQLite
│   ├── web/          # Next.js web app & dashboard (Clerk + Tailwind)
│   └── admin/        # Admin interface
├── extension/        # Chrome Manifest V3 extension (side panel + content script)
├── docs/             # Product & technical documentation
├── scripts/          # Utility scripts (e.g. secret scanning)
├── PRODUCT_OVERVIEW.md
└── PRODUCT_BRIEF.md
```

---

## Getting Started

### Prerequisites

- **Node.js** (v18+ recommended)
- **npm** or **pnpm**
- **Google Chrome** (for loading the unpacked extension)
- **Wrangler** (for local Cloudflare Workers / D1 development)

### 1. API (`apps/api`)

```bash
cd apps/api
npm install
# Configure your environment/secrets (do not commit .env files)
npm run dev
```

### 2. Web Dashboard (`apps/web`)

```bash
cd apps/web
npm install
npm run dev
```

### 3. Chrome Extension (`extension`)

```bash
cd extension
npm install
cp .env.example .env
# Update .env with your API endpoint if needed
npm run build
```

Then load the extension in Chrome:
1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked** and select the `extension/` (or built output) directory.

---

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Cmd/Ctrl + Enter` | Insert draft into X reply box |
| `Cmd/Ctrl + Z` | Undo draft revision |
| `Shift + Cmd/Ctrl + Z` / `Ctrl + Y` | Redo draft revision |
| `Enter` (in angle field) | Apply angle/tone |
| `Shift + Enter` (in angle field) | Add a new line |

---

## Security & Secret Hygiene

- Real `.env` files are gitignored; only `extension/.env.example` is tracked.
- A secret-check script is available at `scripts/check-secrets.py`.

---

## License

All rights reserved unless otherwise specified by the repository owner.
