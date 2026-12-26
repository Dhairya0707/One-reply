import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { parseHTML } from "linkedom";

test("drafting controls remain visible and become disabled instead of disappearing", async () => {
  const [css, js, html] = await Promise.all([
    readFile(new URL("../sidepanel.css", import.meta.url), "utf8"),
    readFile(new URL("../sidepanel.js", import.meta.url), "utf8"),
    readFile(new URL("../sidepanel.html", import.meta.url), "utf8"),
  ]);

  assert.doesNotMatch(
    css,
    /#view-drafting:has\(#drafting-overlay:not\(\.hidden\)\)[^{]*visibility:\s*hidden/,
  );
  assert.match(css, /\.btn-primary:disabled\b/);
  assert.match(css, /#insert-btn:disabled\b/);
  assert.match(css, /\.tile:disabled\b/);

  const { document } = parseHTML(html);
  for (const id of ["generate-btn", "insert-btn", "copy-btn", "regen-btn", "angle-submit"]) {
    assert.ok(document.getElementById(id), `Expected #${id} in sidepanel.html`);
  }

  assert.match(js, /function setDraftingControlsDisabled\(disabled\)/);
  assert.match(js, /setDraftingControlsDisabled\(true\)/);
  assert.match(js, /setDraftingControlsDisabled\(false\)/);
});

test("Open X notice stage includes Signal Bridge, open-tab detection, and focused CTA", async () => {
  const [html, css, js] = await Promise.all([
    readFile(new URL("../sidepanel.html", import.meta.url), "utf8"),
    readFile(new URL("../sidepanel.css", import.meta.url), "utf8"),
    readFile(new URL("../sidepanel.js", import.meta.url), "utf8"),
  ]);

  const { document } = parseHTML(html);
  assert.ok(document.getElementById("notice-stage"));
  assert.ok(document.getElementById("notice-status-pill"));
  assert.ok(document.getElementById("notice-open-tabs"));
  assert.equal(document.getElementById("notice-demo"), null);
  assert.equal(document.getElementById("notice-quick-links"), null);
  assert.ok(document.getElementById("notice-cta"));
  assert.ok(document.getElementById("btn-retry-post"));

  assert.match(css, /\.notice-stage\b/);
  assert.match(css, /\.notice-bridge-pulse\b/);
  assert.match(css, /\.notice-open-tabs\b/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);

  assert.match(js, /async function findOpenXTabs\(\)/);
  assert.match(js, /function renderOpenXTabsList\(tabs\)/);
  assert.match(js, /action === "focus-x"/);
  assert.match(js, /action === "reload-tab"/);
  assert.match(js, /action === "rescan"/);
});

test("Auto keeps shared options accessible and saving does not redraft", async () => {
  const { document } = parseHTML(await readFile(new URL("../sidepanel.html", import.meta.url), "utf8"));
  const sheet = document.querySelector("#params-sheet");
  assert.equal(sheet.querySelector('[data-reply-mode="auto"]').getAttribute("aria-pressed"), "true");
  assert.ok(sheet.querySelector('[data-reply-mode="manual"]'));
  for (const id of ["seg-tone", "seg-length", "seg-style", "pill-approach"]) {
    assert.ok(sheet.querySelector("#manual-dials #" + id));
  }
  for (const feature of ["voice","emojis","context"]) {
    assert.equal(sheet.querySelector('[data-feat="' + feature + '"]').closest("#manual-dials"), null);
  }
  const source = await readFile(new URL("../sidepanel.js", import.meta.url), "utf8");
  const save = source.split('$("apply-params-btn")?.addEventListener')[1].split("// 13.")[0];
  assert.match(save, /await saveParams/);
  assert.doesNotMatch(save, /generateReply\(/);
});

test("sidebar keeps permanent inline tools toggle in Account menu without header clutter", async () => {
  const html = await readFile(new URL("../sidepanel.html", import.meta.url), "utf8");
  const { document } = parseHTML(html);
  assert.equal(document.getElementById("inline-tools-toggle"), null);
  assert.ok(document.getElementById("btn-toggle-inline"));
});
