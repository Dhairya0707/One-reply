import { test } from "node:test";
import assert from "node:assert/strict";
import { assembleReplyPrompt } from "../src/engine.ts";
import { executeGeneration } from "../src/services/ai.ts";
import { extractXStatusId, pickBestMp4Variant, resolveXVideoAsset } from "../src/services/x-video.ts";
import { buildSearchQuery, isLiveWebSearchEnabled, searchLiveWeb } from "../src/services/web-search.ts";

test("Qwen rate limits try GPT-OSS once for text and preserve images on failover", async t => {
  const env = { GROQ_API_KEY: "gsk_mock", NVIDIA_API_KEY: "nvapi_mock" };
  const models = [];
  t.mock.method(globalThis, "fetch", async (_, init) => {
    const body = JSON.parse(init.body);
    models.push(body.model);
    if (body.model.startsWith("qwen/")) return new Response("limited", { status: 429 });
    if (body.model.startsWith("nvidia/")) assert.equal(body.messages[0].content[1].type, "image_url");
    return Response.json({ choices: [{ message: { content: "REPLY: Hello" } }] });
  });
  const options = { prompt: "Reply", maxLen: 160 };
  const text = await executeGeneration(env, options);
  assert.equal(text.model, "openai/gpt-oss-120b");
  assert.equal(text.fallbackUsed, true);
  assert.deepEqual(text.attempts.map(a => a.outcome), ["failed", "succeeded"]);
  const image = await executeGeneration(env, { ...options, imageUrl: "https://pbs.twimg.com/media/example.jpg" });
  assert.equal(image.provider, "nvidia");
  // The Qwen key is still cooling down on the second request.
  assert.deepEqual(models, ["qwen/qwen3.8-27b", "openai/gpt-oss-120b", image.model]);
});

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

test("the default first draft can play along with a format without overriding an answer or a take", () => {
  const defaults = { style: "Plain", tone: "Casual", length: "Short", tactic: "auto" };
  const image = { ...defaults, post: "[Media Post: Image]", hasImage: true };
  for (const source of [image, { ...defaults, post: "HTTP 503: motivation temporarily unavailable" }]) {
    const { prompt } = assembleReplyPrompt(source);
    assert.match(prompt, /tiny original comeback in the same format/);
    assert.match(prompt, /closing claim in TAKEAWAY/);
    assert.doesNotMatch(prompt, /I miss you|01010011|Mirroring the format is optional/i);
  }
  for (const overrides of [{ post: "What does HTTP 503 mean?" }, { take: "say hello in plain English" }, { tactic: "question" }]) {
    assert.doesNotMatch(assembleReplyPrompt({ ...image, ...overrides }).prompt, /\[\[binary:/);
  }
});

test("formatting is model-selected and preserves the complete message and emoji preference", async t => {
  const post = "[Media Post: Image]";
  const input = assembleReplyPrompt({ post, hasImage: true, length: "Short" });
  let content;
  t.mock.method(globalThis, "fetch", async () => Response.json({ choices: [{ message: { content } }] }));
  const draft = async (reply, options = {}) => {
    content = "TAKEAWAY: A hidden message\nINTENT: Play along\nREPLY: " + reply;
    return (await executeGeneration({ GROQ_API_KEY: "gsk_mock" }, { ...input, post, imageOnly: true, ...options })).text;
  };
  const bits = "01010100 01101111 01101111 00100000 01101100 01100001 01110100 01100101";
  assert.equal(await draft("[[binary:Too late]] 😏"), bits + " 😏");
  assert.equal(await draft("[[binary:Too late]] 😏", { allowEmoji: false }), bits);
  assert.equal(await draft("[[binary:01001000 01101001]]"), "01001000 01101001");
  assert.equal(await draft("[[hex:café]]"), "63 61 66 c3 a9");
  assert.equal(await draft("[[binary:Too late]]", { maxLen: 60 }), "Too late");
  assert.equal(await draft("there goes the secret"), "there goes the secret");
});

test("a formatted draft copied from a nearby comment gets one fresh attempt", async t => {
  const post = "[Media Post: Image]";
  const threadComments = [{ handle: "@reader", text: "01001000 01101001 😔" }];
  const input = assembleReplyPrompt({ post, hasImage: true, contextAware: true, threadComments });
  const calls = [];
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    calls.push(JSON.parse(init.body).messages);
    const content = calls.length === 1 ? "REPLY: [[binary:Hi]] 😏" : "REPLY: [[binary:Hey]]";
    return Response.json({ choices: [{ message: { content } }] });
  });
  const result = await executeGeneration(
    { GROQ_API_KEY: "gsk_mock", NVIDIA_API_KEY: "nvapi_mock" },
    { ...input, post, threadComments, imageOnly: true }
  );
  assert.equal(calls.length, 2);
  assert.match(JSON.stringify(calls[1]), /different comeback/);
  assert.equal(result.text, "01001000 01100101 01111001");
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

test("video prompt guides full-clip comprehension and Hinglish meme humor", () => {
  const { prompt } = assembleReplyPrompt({
    post: "[Media Post: Video]",
    hasVideo: true,
    videoDurationSec: 7.7,
    videoTranscript: "Manager ki burai karni hai kya?",
    tone: "Casual",
    style: "Plain",
  });
  assert.match(prompt, /watch the entire clip from start to finish including cuts, reactions, on-screen text, and spoken audio/);
  assert.match(prompt, /VIDEO CAPTIONS\/SPEECH: "Manager ki burai karni hai kya\?"/);
  assert.match(prompt, /Do not latch onto incidental background props/);
  assert.match(prompt, /play along with the bit instead of making a dry literal observation/);
});

test("video posts route directly to NVIDIA Omni with video_url and skip Groq", async () => {
  const calls = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    const body = JSON.parse(init.body);
    calls.push({ url: String(url), body });
    return Response.json({
      model: "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning",
      choices: [{
        message: {
          reasoning_content: "Starts on laptop caption about roasting manager, cuts to Panchayat colleague smiling.",
          content: [
            "VIBE: casual",
            "MOOD: amused",
            "FIT: High fit",
            "TAKEAWAY: Colleague immediately perks up to roast the manager",
            "INTENT: Reaction",
            "REPLY: Kaam baad mein hoga, pehle chai lao aur baitho ☕😂",
          ].join("\n"),
        },
      }],
    });
  };

  try {
    const result = await executeGeneration(
      {
        GROQ_API_KEY: "gsk_should_not_run_first",
        NVIDIA_API_KEY: "nvapi_mock_video",
        NVIDIA_MODEL: "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning",
      },
      {
        prompt: "Reply to video meme",
        imageUrl: "https://pbs.twimg.com/amplify_video_thumb/poster.jpg",
        videoUrl: "https://video.twimg.com/amplify_video/123/vid/480x852/clip.mp4",
        hasVideo: true,
        tone: "Casual",
        maxLen: 160,
      },
    );
    assert.equal(calls.length, 1);
    assert.match(calls[0].url, /integrate\.api\.nvidia\.com/);
    assert.equal(calls[0].body.messages[0].content[0].type, "video_url");
    assert.equal(calls[0].body.messages[0].content.some((p) => p.type === "image_url"), false);
    assert.equal(calls[0].body.reasoning_budget, 512);
    assert.equal(result.provider, "nvidia");
    assert.match(result.text, /pehle chai lao/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("multi-image and humor orchestration calibrates Groq Qwen reasoning_effort and token budget", async () => {
  let capturedBody = null;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (_url, init) => {
    capturedBody = JSON.parse(init.body);
    return Response.json({
      model: "qwen/qwen3.8-27b",
      choices: [{
        message: {
          reasoning: "Two-panel meme comparison.",
          content: "VIBE: casual\nMOOD: amused\nFIT: High fit\nTAKEAWAY: Before and after deploy\nINTENT: Reaction\nREPLY: Production bugs always wait until Friday 6pm 😭",
        },
      }],
    });
  };

  try {
    const result = await executeGeneration(
      { GROQ_API_KEY: "gsk_mock_images", GROQ_MODEL: "qwen/qwen3.8-27b" },
      {
        prompt: "Reply to meme",
        imageUrl: "https://pbs.twimg.com/media/1.jpg",
        imageUrls: ["https://pbs.twimg.com/media/1.jpg", "https://pbs.twimg.com/media/2.jpg"],
        hasVideo: false,
        tone: "Casual",
        maxLen: 160,
      },
    );
    assert.equal(capturedBody.reasoning_effort, "low");
    assert.equal(capturedBody.reasoning_format, "parsed");
    assert.equal(capturedBody.max_tokens, 1000);
    assert.equal(capturedBody.messages[0].content.filter((c) => c.type === "image_url").length, 2);
    assert.match(result.reasoning, /Two-panel meme/);
    assert.match(result.text, /Friday 6pm/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("resolves MP4 video variant from X syndication metadata", async () => {
  assert.equal(extractXStatusId(null, "https://x.com/payalpixel/status/2131975538143298013"), "2131975538143298013");
  assert.equal(
    pickBestMp4Variant([
      { content_type: "application/x-mpegURL", url: "https://video.twimg.com/a.m3u8" },
      { content_type: "video/mp4", bitrate: 632000, url: "https://video.twimg.com/low.mp4" },
      { content_type: "video/mp4", bitrate: 2176000, url: "https://video.twimg.com/720p.mp4" },
      { content_type: "video/mp4", bitrate: 10368000, url: "https://video.twimg.com/1080p.mp4" },
    ]),
    "https://video.twimg.com/720p.mp4",
  );

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => Response.json({
    video: {
      durationMs: 7685,
      variants: [
        { type: "video/mp4", bitrate: 950000, src: "https://video.twimg.com/480p.mp4" },
      ],
    },
  });
  try {
    const resolved = await resolveXVideoAsset({ postId: "2131975538143298013" });
    assert.equal(resolved.videoUrl, "https://video.twimg.com/480p.mp4");
    assert.equal(resolved.durationSec, 7.7);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("video fallback starts after a bounded NVIDIA timeout and retains the poster", async t => {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    calls.push({ url: String(url), body: JSON.parse(init.body) });
    if (String(url).includes("nvidia.com")) {
      assert.ok(init.signal);
      throw new DOMException("timed out", "TimeoutError");
    }
    return Response.json({ choices: [{ message: { content: "REPLY: That's a twist" } }] });
  });
  const result = await executeGeneration(
    { GROQ_API_KEY: "gsk_mock", NVIDIA_API_KEY: "nvapi_mock" },
    { prompt: "Reply to the video", videoUrl: "https://video.twimg.com/a.mp4", imageUrl: "https://pbs.twimg.com/a.jpg", hasVideo: true, maxLen: 160 },
  );
  assert.equal(result.provider, "groq");
  assert.equal(result.attempts[0].outcome, "timeout");
  assert.match(JSON.stringify(calls[1].body), /No video is available/);
  assert.match(JSON.stringify(calls[1].body), /pbs.twimg.com/);
});

test("video post falls back to Groq only if NVIDIA fails", async () => {
  const calls = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    const body = JSON.parse(init.body);
    calls.push({ url: String(url), body });
    if (String(url).includes("nvidia.com")) {
      return new Response("upstream timeout", { status: 503 });
    }
    return Response.json({
      choices: [{
        message: {
          content: "<think>Fallback draft</think>\nVIBE: casual\nMOOD: amused\nFIT: High fit\nTAKEAWAY: Dropping work to gossip\nINTENT: Reaction\nREPLY: Instant team meeting whenever the manager steps out 😭",
        },
      }],
    });
  };

  try {
    const result = await executeGeneration(
      {
        GROQ_API_KEY: "gsk_mock_fallback",
        NVIDIA_API_KEY: "nvapi_mock_primary",
        NVIDIA_MODEL: "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning",
      },
      {
        prompt: "Reply to clip",
        videoUrl: "https://video.twimg.com/tweet_video/clip.mp4",
        imageUrl: "https://pbs.twimg.com/media/poster.jpg",
        hasVideo: true,
        isGif: true,
        maxLen: 160,
      },
    );
    assert.equal(calls.length, 2);
    assert.match(calls[0].url, /integrate\.api\.nvidia\.com/);
    assert.match(calls[1].url, /api\.groq\.com/);
    assert.equal(result.fallbackUsed, true);
    assert.equal(result.provider, "groq");
    assert.doesNotMatch(result.text, /<think>/);
    assert.match(result.text, /Instant team meeting/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("live web search is gated by feature flag, supports TinySearch + TinyFetch with caching, and injects date/web context", async () => {
  assert.equal(isLiveWebSearchEnabled({ TINYFISH_API_KEY: "tf_key" }), false);
  assert.equal(isLiveWebSearchEnabled({ LIVE_WEB_SEARCH_ENABLED: "false", TINYFISH_API_KEY: "tf_key" }), false);
  assert.equal(isLiveWebSearchEnabled({ LIVE_WEB_SEARCH_ENABLED: "true", TINYFISH_API_KEY: "tf_key" }), true);
  assert.equal(isLiveWebSearchEnabled({ LIVE_WEB_SEARCH_ENABLED: "true", SERPER_API_KEY: "serper_key" }), true);

  const skipped = await searchLiveWeb(
    { LIVE_WEB_SEARCH_ENABLED: "false", TINYFISH_API_KEY: "tf_key" },
    { postId: "999", post: "GPT-6.3 Astra vs Gemini 4 Neon" },
  );
  assert.equal(skipped.outcome, "skipped");
  assert.equal(skipped.used, false);

  const query = buildSearchQuery({
    post: "Thoughts on GPT-6.3 Astra vs Gemini 4 Neon? https://t.co/abc #AI",
    take: "coding benchmarks",
  });
  assert.match(query, /GPT-6\.3 Astra vs Gemini 4 Neon/);
  assert.doesNotMatch(query, /https:\/\/t\.co/);

  let searchCalls = 0;
  let fetchCalls = 0;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    const u = String(url);
    assert.equal(init.headers["X-API-Key"], "tinyfish_test_key");
    if (u.startsWith("https://api.search.tinyfish.ai")) {
      searchCalls++;
      return Response.json({
        results: [
          {
            title: "GPT-6.3 Astra Benchmarks Released",
            snippet: "OpenAI introduced Astra with improved agentic coding scores.",
            published_date: "2026-12-12",
            site_name: "OpenAI News",
            url: "https://example.com/astra",
          },
        ],
      });
    }
    if (u === "https://api.fetch.tinyfish.ai") {
      fetchCalls++;
      return Response.json({
        success: true,
        results: [
          {
            url: "https://example.com/launch",
            status: 200,
            title: "Astra Launch Notes",
            description: "Official release highlights for Astra coding model.",
            text: "# Astra Launch\nSupports multi-file repo edits and fast tool use.",
          },
        ],
      });
    }
    throw new Error(`Unexpected URL: ${u}`);
  };

  try {
    const env = { LIVE_WEB_SEARCH_ENABLED: "true", TINYFISH_API_KEY: "tinyfish_test_key" };
    const first = await searchLiveWeb(env, {
      postId: "2131988541039067432",
      post: "GPT-6.3 Astra vs Gemini 4 Neon",
      linkUrl: "https://example.com/launch",
    });
    assert.equal(first.outcome, "succeeded");
    assert.equal(first.provider, "tinyfish");
    assert.equal(first.used, true);
    assert.equal(first.fetchedLink, true);
    assert.equal(first.cacheHit, false);
    assert.equal(searchCalls, 1);
    assert.equal(fetchCalls, 1);
    assert.match(first.contextBlock, /LIVE WEB CONTEXT/);
    assert.match(first.contextBlock, /GPT-6\.3 Astra Benchmarks Released/);
    assert.match(first.contextBlock, /Astra Launch Notes/);

    const second = await searchLiveWeb(env, {
      postId: "2131988541039067432",
      post: "GPT-6.3 Astra vs Gemini 4 Neon",
      linkUrl: "https://example.com/launch",
    });
    assert.equal(second.cacheHit, true);
    assert.equal(searchCalls, 1);
    assert.equal(fetchCalls, 1);

    const { prompt } = assembleReplyPrompt({
      post: "GPT-6.3 Astra vs Gemini 4 Neon",
      currentDate: "2026-12-13",
      postTimestamp: "2026-12-13T05:44:00.000Z",
      webContext: first.contextBlock,
    });
    assert.match(prompt, /CURRENT DATE: 2026-12-13 \| POST DATE: 2026-12-13/);
    assert.match(prompt, /LIVE WEB CONTEXT/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("liveWebUsed keeps Groq for compact prompts and routes large web-enriched prompts to NVIDIA", async () => {
  const calls = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), body: JSON.parse(init.body) });
    if (String(url).includes("api.groq.com")) {
      return Response.json({
        model: "qwen/qwen3.8-27b",
        choices: [{
          message: {
            content: "VIBE: casual\nMOOD: curious\nFIT: High fit\nTAKEAWAY: Comparing Astra and Neon\nINTENT: Observation\nREPLY: Astra still leads on tricky multi-file code, while Neon feels noticeably cleaner in normal writing.",
          },
        }],
      });
    }
    return Response.json({
      model: "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning",
      choices: [{
        message: {
          content: "VIBE: casual\nMOOD: curious\nFIT: High fit\nTAKEAWAY: Comparing Astra and Neon\nINTENT: Observation\nREPLY: Astra handles heavy multi-file work better, while Neon is much smoother for everyday writing.",
        },
      }],
    });
  };

  try {
    const compact = await executeGeneration(
      {
        GROQ_API_KEY: "gsk_compact_live_web",
        NVIDIA_API_KEY: "nvapi_live_web",
        NVIDIA_MODEL: "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning",
      },
      {
        prompt: "Reply with compact live web context",
        liveWebUsed: true,
        maxLen: 215,
      },
    );
    assert.equal(compact.provider, "groq");

    const heavy = await executeGeneration(
      {
        GROQ_API_KEY: "gsk_heavy_live_web",
        NVIDIA_API_KEY: "nvapi_live_web",
        NVIDIA_MODEL: "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning",
      },
      {
        prompt: "x".repeat(9000),
        liveWebUsed: true,
        maxLen: 215,
      },
    );
    assert.equal(heavy.provider, "nvidia");
    assert.equal(calls.length, 2);
    assert.match(calls[0].url, /api\.groq\.com/);
    assert.match(calls[1].url, /integrate\.api\.nvidia\.com/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("truncated header-only model output never leaks MOOD/FIT/TAKEAWAY tags and triggers failover", async () => {
  let callCount = 0;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    callCount++;
    if (callCount === 1) {
      return Response.json({
        model: "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning",
        choices: [{
          message: {
            content: "MOOD: friendly\nFIT: High fit\nTAKEAWAY: Share thoughts on AI tier rankings\nINTENT: Comment\nREPLY:",
          },
        }],
      });
    }
    return Response.json({
      model: "qwen/qwen3.8-27b",
      choices: [{
        message: {
          content: "VIBE: casual\nMOOD: amused\nFIT: High fit\nTAKEAWAY: Snake tier list meme\nINTENT: Reaction\nREPLY: Putting the Nokia snake at the bottom is cold 😭",
        },
      }],
    });
  };

  try {
    const result = await executeGeneration(
      {
        GROQ_API_KEY: "gsk_mock_backup",
        NVIDIA_API_KEY: "nvapi_mock_primary",
      },
      {
        prompt: "Reply to video meme",
        hasVideo: true,
        maxLen: 160,
      },
    );
    assert.equal(callCount, 2);
    assert.equal(result.fallbackUsed, true);
    assert.doesNotMatch(result.text, /MOOD:|FIT:|TAKEAWAY:|INTENT:|REPLY:/);
    assert.match(result.text, /Nokia snake/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("extended voice guidance reaches drafting without copying private cadence examples", () => {
  const userProfile = [
    "### Writing Voice",
    "Keep questions short and grounded in the other person's experience. ".repeat(75),
    "### Guardrails",
    "Avoid artificial enthusiasm.",
    "### Voice Examples",
    "> Private sample wording",
  ].join("\n");
  const { prompt } = assembleReplyPrompt({ post: "How was the launch?", userProfile, useMyVoice: true });
  assert.match(prompt, /Avoid artificial enthusiasm/);
  assert.doesNotMatch(prompt, /Private sample wording/);
  const disabled = assembleReplyPrompt({ post: "How was the launch?", userProfile, useMyVoice: false });
  assert.doesNotMatch(disabled.prompt, /Avoid artificial enthusiasm/);
});
