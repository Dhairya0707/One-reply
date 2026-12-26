import { test } from "node:test";
import assert from "node:assert/strict";
import { sanitizeReplyText } from "../core/reply-text.js";

test("removes invalid surrogate halves and orphan skin-tone modifiers while preserving valid emoji", () => {
  assert.equal(sanitizeReplyText("hi \ud83d there \udc00"), "hi  there ");
  assert.equal(sanitizeReplyText("google takes their time \u{1F3FB}").trim(), "google takes their time");
  for (const text of ["👩🏽‍💻", "👍🏻", "🫠", "🇮🇳", "नमस्ते", "你好"]) {
    assert.equal(sanitizeReplyText(text), text);
  }
});
