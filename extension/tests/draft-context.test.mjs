import test from "node:test";
import assert from "node:assert/strict";
import { draftContext } from "../core/draft-context.js";

test("regenerate restores the selected angle and excludes redo entries", () => {
  const history = ["a","b","c","d","e","f"].map(text => ({text, take: text + " angle"}));
  assert.deepEqual(draftContext(history, 4), { take: "e angle", previousDrafts: ["b","c","d","e"] });
  assert.equal(draftContext(history, 4, " new ").take, "new");
  assert.equal(draftContext(history, 4).take, "e angle");
  assert.deepEqual(draftContext([], -1), { take: "", previousDrafts: [] });
});

test("clearing saved angle drops take while keeping prior drafts for diversity", () => {
  const history = [
    { text: "Postgres saved me twice during deploys.", take: "" },
    { text: "Twice during deploys, Postgres saved me.", take: "" },
  ];
  assert.deepEqual(draftContext(history, 1), {
    take: "",
    previousDrafts: [
      "Postgres saved me twice during deploys.",
      "Twice during deploys, Postgres saved me.",
    ],
  });
});

test("undo followed by refinement retains original angle rather than refinement mode", () => {
  const history = [
    { text: "First draft", take: "Postgres saved me twice" },
    { text: "Second draft", take: "Postgres saved me twice" },
    { text: "Undone future draft", take: "different angle" },
  ];
  assert.deepEqual(draftContext(history, 0), {
    take: "Postgres saved me twice",
    previousDrafts: ["First draft"],
  });
});
