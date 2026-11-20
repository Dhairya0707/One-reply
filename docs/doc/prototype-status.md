# Prototype status

## Current shape

The repository currently contains a standalone Chrome Manifest V3 extension in `extension/`. The Side Panel is the primary UI. There is no active web app implementation in this repository, despite older context text that mentions a Next.js app.

## Implemented in source

- Chrome Side Panel opens from the extension toolbar action with clean view separation: Daily Drafting vs dedicated Voice Studio.
- Top header includes brand mark and interactive Voice Status Pill (`Voice: Ready` or `Set up voice →`).
- If no voice profile exists, a compact callout card prompts setup without cluttering daily drafting.
- X content script reads visible post text, status permalink, and images.
- Voice Studio features 3 distinct cards: Track A (Original Posts, max 40), Track B (Replies, max 50 • Primary Signal), and Synthesized Profile & Custom Rules.
- Strict Tab Guards verify active X tab before allowing scanning (Posts tab for Track A; Replies tab for Track B), with one-click shortcut navigation buttons (`Open Posts Tab ↗` / `Open Replies Tab ↗`).
- Smart low-signal filter discards 1-word/noise reactions (< 3 words unless asking a clear question), and lightweight media awareness tags replies reacting to visual media.
- In-page floating scan pill at bottom-right of X page displays live scan progress with a Stop button, highlights captured tweets in real time with `✓ Captured #N` badges, and restores scroll position when done.
- Scrollable sample previews in Track A and Track B allow reviewing snippets and deleting individual samples before synthesizing.
- Non-binding Markdown voice profile synthesis using `gemini-3.5-flash-lite` (weighted replies as primary conversational signal and posts as secondary framing signal).
- Voice samples stored strictly in separate `adoptedPosts` and `adoptedReplies` arrays deduplicated by status ID.
- Build step reads `GEMINI_API_KEY` from `extension/.env` and bundles the Google GenAI SDK with fallback model support (`gemini-3.5-flash-lite`, `gemini-2.5-flash`, `gemini-2.0-flash`).

## Implemented but not yet reliable / verified

- X profile collection scrolls the page and shows an in-page progress badge. It has a hard 50-scroll attempt cap, stops at sample caps (20 posts, 30 replies), and also stops after repeated unchanged page height.
- Profile post/reply classification is heuristic. Current code infers item ownership from status links and profile handle; current X markup may not expose enough information consistently. Tab detection also depends on selected-tab text and/or route. This must be validated and likely redesigned before claiming accuracy.
- Image URLs are included as text in the prompt. They are **not** sent as image bytes, so this is not vision support.
- Extension was built and syntax-checked locally. It has not been systematically tested against live X page variants or verified in Chrome after the most recent UI changes.

## Known risks

- X changes its DOM and tab routing. Scraping can misclassify, miss, or duplicate content.
- Profile scanning scrolls the X page. It must be bounded, visibly indicated, reversible (restore scroll), and strictly limited to the selected category.
- The user's Gemini key was pasted into chat during development and was at one point embedded in the generated `dist/service-worker.js`. Treat that key as compromised: revoke it and create a replacement. Never commit `.env` or `dist/`.
- A build-time key is extractable from any distributed extension bundle. It is only suitable for a personal prototype, not a public release.
- The README previously had stale instructions about entering a key in Settings; use `.env` and build instructions below.

## Local setup

From `extension/`:

1. Install Node.js and run `npm install`.
2. Create `.env` containing `GEMINI_API_KEY=your_rotated_key`.
3. Run `npm run build`.
4. In Chrome, open `chrome://extensions`, enable Developer mode, and load the `extension/` directory unpacked.
5. After rebuilding, use the extension reload control and refresh the X tab so the content script reloads.

Do not put a working API key in documentation, screenshots, source code, or version control.
