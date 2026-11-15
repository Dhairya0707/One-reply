# OneReply Chrome extension (prototype)

A no-login, human-controlled reply drafting companion. It reads the visible X post, takes your own point, drafts a reply with Gemini, then lets you edit and copy. It never posts.

## Build and load

1. Install Node.js 20+ and run `npm install` in this folder.
2. Run `npm run build`.
3. Visit `chrome://extensions`, enable Developer mode, choose **Load unpacked**, and select this folder.
5. Open X, click the OneReply toolbar button to open the side panel, and add your Gemini API key in Settings.

The Google GenAI SDK is bundled by esbuild for service worker use. The extension stores the API key in Chrome local extension storage; anyone with access to your browser profile or unpacked extension can access it. Create a restricted key for prototyping and remove it from Settings when finished.
