import { test } from "node:test";
import assert from "node:assert/strict";
import { sanitizeReplyText } from "../core/reply-text.js";

test("removes invalid surrogate halves while preserving Unicode and emoji", () => {
  assert.equal(sanitizeReplyText("hi \ud83d there \udc00"), "hi  there ");
  for (const text of ["👩🏽‍💻", "🫠", "🇮🇳", "नमस्ते", "你好"]) {
    assert.equal(sanitizeReplyText(text), text);
  }
});
