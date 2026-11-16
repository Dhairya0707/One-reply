# OneReply Chrome extension prototype

A no-login Chrome Side Panel prototype for writing X replies in the user's voice. It drafts, edits, and copies; it never posts.

## Build

Requirements: Node.js 20+.

```sh
npm install
cp .env.example .env
# Edit .env and set GEMINI_API_KEY to a rotated key
npm run build
```

Then open `chrome://extensions`, enable Developer mode, and choose **Load unpacked**. Select this `extension/` directory. After rebuilding, click the extension's reload icon and refresh the X tab.

## Voice setup

Open your profile's **Posts** tab and choose **Adopt posts** (up to 20). Open **Replies** and choose **Adopt replies** (up to 30). Review the separate counts, then choose **Build / rebuild profile**. The current X scraping implementation is experimental; see [prototype status](../docs/prototype-status.md).

## Key handling

The build reads `GEMINI_API_KEY` from `.env`, which is git-ignored, and embeds it in the generated service worker. Anyone who can inspect that bundle can recover the key. This approach is only for personal prototyping; do not distribute the bundle. Revoke any key that was pasted into chat or otherwise exposed.
