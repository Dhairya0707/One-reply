import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { parseHTML } from "linkedom";
import { build } from "esbuild";

const bundle = (await build({ entryPoints: [new URL("../content.js", import.meta.url).pathname],
  bundle: true, format: "iife", write: false })).outputFiles[0].text;
const panel = await readFile(new URL("../sidepanel.js", import.meta.url), "utf8");

function row(author, path, text, extra = "") {
  return `<article data-testid="tweet"><div data-testid="User-Name">
    <a href="/${author}">@${author}</a><a href="${path}"><time datetime="2026-12-11T12:00:00Z">Dec 11</time></a>
    </div>${text}${extra}</article>`;
}

async function scan(kind, html) {
  const location = new URL("https://x.com/owner" + (kind === "replies" ? "/with_replies" : ""));
  const { document, Node } = parseHTML(`<html><body><a data-testid="AppTabBar_Profile_Link" href="/owner"></a><main>${html}</main></body></html>`);
  for (const link of document.querySelectorAll("a")) link.pathname = new URL(link.href, location).pathname;
  const listeners = [], progress = [], storage = {}, handlers = {};
  const chrome = {
    runtime: { id: "fixture", onMessage: { addListener(fn) { listeners.push(fn); } },
      sendMessage: async msg => { if (msg.type === "VOICE_SCAN_PROGRESS") progress.push(msg.count); } },
    storage: { local: { get: async () => storage, set: async data => Object.assign(storage, data) } },
  };
  const window = { document, location, innerHeight: 800, scrollY: 0, scrollBy() {}, scrollTo() {}, addEventListener() {} };
  vm.runInNewContext(bundle, { window, document, chrome, location, Node, URL, URLSearchParams,
    MutationObserver: class { observe() {} }, requestAnimationFrame() {}, clearTimeout() {},
    setTimeout(fn, ms) { if (ms === 500) fn(); }, console });
  const sendTabMessage = (_, msg) => new Promise(resolve => {
    for (const listener of listeners) listener(msg, {}, resolve);
  });
  const $ = id => ({ addEventListener(_, fn) { handlers[id] = fn; }, classList: { add() {}, remove() {} } });
  vm.runInNewContext(panel.slice(panel.indexOf("// Scan & Clear Posts Handlers"), panel.indexOf("// Profile Markdown Formatter")), {
    $, chrome, sendTabMessage, getActiveTab: async () => ({ id: 1 }), refreshVoiceStudio() {},
    scanTabs: {}, scanErrors: {}, isScanningPosts: false, isScanningReplies: false,
  });
  await handlers[kind === "posts" ? "btnScanPosts" : "btnScanReplies"]();
  return { storage, progress };
}

test("Posts scan saves image captions once, excluding quoted text and other authors", async () => {
  const post = row("owner", "/i/status/123", '<div lang="en">Shipping something this weekend?</div><div data-testid="tweetPhoto"></div>',
    '<div data-testid="quoteTweet"><div data-testid="tweetText">Someone else wrote this</div></div>');
  const other = row("other", "/other/status/987", '<div data-testid="tweetText">Another person wrote this</div><a href="/owner/status/123"></a>');
  const { storage, progress } = await scan("posts", post + post + other);
  assert.deepEqual(progress, [1]);
  assert.equal(storage.adoptedPosts.length, 1);
  assert.equal(storage.adoptedPosts[0].text, "Shipping something this weekend?");
  assert.equal(storage.adoptedPosts[0].id, "123");
});

test("Replies scan saves authored text from neutral and canonical permalinks", async () => {
  const { storage, progress } = await scan("replies",
    row("owner", "/i/web/status/234", '<div data-testid="tweetText">This works for me.</div>') +
    row("owner", "/owner/status/235", '<div data-testid="tweetText">Which tool did you use?</div>'));
  assert.deepEqual(progress, [2]);
  assert.equal(storage.adoptedReplies.length, 2);
});

test("compact rows without status links save only the exact owner's text", async () => {
  const compact = handle => `<article><div data-testid="User-Name"><a href="/${handle}">@${handle}</a></div>
    <div data-testid="tweetText">A longer post from ${handle}.</div></article>`;
  const { storage, progress } = await scan("posts", compact("owner2") + compact("owner"));
  assert.deepEqual(progress, [1]);
  assert.equal(storage.adoptedPosts[0].text, "A longer post from owner.");
});
