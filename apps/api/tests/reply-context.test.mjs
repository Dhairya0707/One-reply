import { test } from "node:test";
import assert from "node:assert/strict";
import { assembleReplyPrompt } from "../src/engine.ts";
import { executeGeneration } from "../src/services/ai.ts";

test("user input guides a reply in fresh wording", () => {
  const { prompt } = assembleReplyPrompt({ post: "Which tool do you prefer?", take: "I prefer Claude for coding" });
  assert.match(prompt, /USER INPUT: I prefer Claude for coding/);
  assert.match(prompt, /fresh wording/);
  assert.match(prompt, /Keep editing instructions and meta commentary out of the reply/);
});

test("a short opinion stays prospective and does not turn into an exclusive claim", () => {
  const { prompt } = assembleReplyPrompt({
    post: "Claude pulled up and ended the entire AI debate.",
    take: "he is actually so good and will definatliy help",
    hasImage: true,
  });
  assert.match(prompt, /brief compliment about the subject is a valid opinion/);
  assert.match(prompt, /Expected usefulness does not imply past or current use/);
  assert.match(prompt, /Do not add exclusivity/);
});

test("a shared link must show up in the reply without invented details", () => {
  const { prompt, isPostQuestion } = assembleReplyPrompt({
    post: "wtfff ???!! its free?? skinsui.dev",
    linkDomain: "skinsui.dev",
    hasLink: true,
  });
  assert.match(prompt, /LINK CONTEXT: skinsui\.dev/);
  assert.match(prompt, /make it clear you noticed it/);
  assert.match(prompt, /do not invent features, prices, or specs/);
  assert.equal(isPostQuestion, false);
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
  assert.match(prompt, /Reply directly to the selected post/);
  assert.match(prompt, /do not invent personal facts/);
  assert.match(prompt, /Do not replace the answer with a joke/);
});

test("the selected post stays distinct from comments, even comments by its author", () => {
  const { prompt, isPostQuestion } = assembleReplyPrompt({
    post: "I tried a food ordering tool",
    authorHandle: "piyushkumarr_",
    take: "I am curious how it works",
    threadComments: [
      { handle: "@abhigyanbuilds", text: "Will AI pick my food now?" },
      { handle: "@piyushkumarr_", text: "I'm ordering after one month" },
    ],
  });
  assert.equal(isPostQuestion, false);
  assert.match(prompt, /SELECTED POST .*"author":"@piyushkumarr_","text":"I tried a food ordering tool"/);
  assert.match(prompt, /"commenter":"@abhigyanbuilds","text":"Will AI pick my food now\?"/);
  assert.match(prompt, /"commenter":"@piyushkumarr_","text":"I'm ordering after one month"/);
  assert.match(prompt, /reflects that person's opinion, question, or unverified claim/);
  assert.match(prompt, /Do not combine their statements with the selected post/);
  assert.match(prompt, /USER INPUT: I am curious how it works/);
});

test("an emoji-captioned video uses the scene premise rather than naming an object", () => {
  const { prompt } = assembleReplyPrompt({
    post: "🤣🤣🤣",
    hasVideo: true,
    imageAlt: "Office drama and you don't want to get involved",
    tone: "Casual",
    style: "Plain",
  });
  assert.match(prompt, /Read any legible on-screen text as part of the post/);
  assert.match(prompt, /identify the behavior or contrast/);
  assert.match(prompt, /Naming a visible character.*too generic/);
  assert.match(prompt, /An understated reaction can continue a joke/);
  assert.match(prompt, /TAKEAWAY: \[4-12 words stating the request, situation, joke, or contrast/);
  assert.doesNotMatch(prompt, /Hook onto ONE specific detail/);
});

test("a short answer keeps the definition and literal moth as separate facts", async () => {
  const post = 'Can I ask a dumb tech question?\nWhy is a software problem called a "bug"?\nWas there ever a real bug?';
  const { prompt, isPostQuestion, maxLen } = assembleReplyPrompt({ post, length: "Short", style: "Sharp" });
  assert.equal(isPostQuestion, true);
  assert.equal(maxLen, 220);
  assert.equal(assembleReplyPrompt({ post: "Quick question. Why is it called a bug? Was it ever a real bug?", length: "Short" }).maxLen, 220);
  assert.match(prompt, /Cover each substantive question/);
  assert.match(prompt, /Skip permission-seeking or rhetorical openers/);
  assert.match(prompt, /distinguish the example from its origin/);
  assert.equal(assembleReplyPrompt({ post: "Why is this a bug?", length: "Short" }).maxLen, 140);

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => Response.json({
    choices: [{ message: { content: [
      "VIBE: casual", "MOOD: curious", "FIT: High fit", "TAKEAWAY: Meaning and literal bug", "INTENT: Answer",
      "REPLY: A bug is a fault, and engineers used the term before computers.",
      "The literal bug was a moth found in Harvard's Mark II in 1947.",
    ].join("\n") } }],
  });
  try {
    const result = await executeGeneration({ GROQ_API_KEY: "gsk_mock_question" }, { prompt, maxLen, isPostQuestion });
    assert.match(result.text, /engineers used the term before computers.*literal bug was a moth/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Roman-script Hinglish drafts ask for natural phrasing and a fresh reaction", () => {
  const { prompt } = assembleReplyPrompt({
    post: "Ab pakdi hai na December ne speed kal 1 thi aaj 10 December ho gayi",
    tone: "Casual",
    style: "Sharp",
    length: "Short",
  });
  assert.match(prompt, /Match the selected post's conversational language and script/);
  assert.match(prompt, /Roman-script Hinglish/);
  assert.match(prompt, /Avoid translating English idioms word for word/);
  assert.match(prompt, /rather than simply repeating the observation/);
});

test("optional emojis are encouraged on playful regenerations without weakening the off setting", () => {
  const input = {
    post: "Ab pakdi hai na December ne speed kal 1 thi aaj 10 December ho gayi",
    tone: "Casual",
    previousDrafts: ["December is flying", "Already the tenth", "Time is going fast"],
  };
  const enabled = assembleReplyPrompt({ ...input, allowEmoji: true }).prompt;
  assert.match(enabled, /A single fitting emoji is welcome in casual banter/);
  assert.match(enabled, /The recent drafts were text-only/);
  assert.match(enabled, /Keep it text-only if the context does not support one/);
  assert.doesNotMatch(assembleReplyPrompt({ ...input, previousDrafts: ["Already the tenth 😭"] }).prompt, /The recent drafts were text-only/);
  const disabled = assembleReplyPrompt({ ...input, allowEmoji: false }).prompt;
  assert.match(disabled, /Strictly zero emojis/);
  assert.doesNotMatch(disabled, /natural place for one fitting emoji/);
});
