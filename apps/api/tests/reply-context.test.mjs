import { test } from "node:test";
import assert from "node:assert/strict";
import { assembleReplyPrompt } from "../src/engine.ts";

test("user input guides a reply in fresh wording", () => {
  const { prompt } = assembleReplyPrompt({ post: "Which tool do you prefer?", take: "I prefer Claude for coding" });
  assert.match(prompt, /USER INPUT: I prefer Claude for coding/);
  assert.match(prompt, /fresh wording/);
  assert.match(prompt, /Do not copy instructions, meta commentary, or the input verbatim/);
});

test("only the first ten nearby replies enter the prompt when enabled", () => {
  const threadComments = Array.from({ length: 11 }, (_, i) => i + 1).map((n) => ({ handle: `@user${n}`, text: `reply number ${n}` }));
  const enabled = assembleReplyPrompt({ post: "A post", threadComments, contextAware: true }).prompt;
  assert.match(enabled, /reply number 1/);
  assert.match(enabled, /reply number 3/);
  assert.match(enabled, /reply number 10/);
  assert.doesNotMatch(enabled, /reply number 11/);
  const disabled = assembleReplyPrompt({ post: "A post", threadComments, contextAware: false }).prompt;
  assert.doesNotMatch(disabled, /reply number [1-4]/);
});

test("image and thread context support answering a question rather than distracting from it", () => {
  const { prompt } = assembleReplyPrompt({ post: "Where do you deploy your projects?", hasImage: true, threadComments: [{ handle: "@a", text: "Vercel" }], contextAware: true });
  assert.match(prompt, /prioritize the author's actual question/);
  assert.match(prompt, /answering the author and preserving the user's position comes first/);
  assert.match(prompt, /do not invent personal facts/);
  assert.match(prompt, /Do not replace the answer with a joke/);
});
