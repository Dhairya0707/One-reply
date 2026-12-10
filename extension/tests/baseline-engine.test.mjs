import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  isQuestionPost,
  resolveTacticInstruction,
  resolveSpinInstruction,
  resolvePitchInstruction,
  resolveToneInstruction,
  resolveLengthConstraints,
  lintReply,
  calculateNovelty,
  assembleReplyPrompt,
} from "../core/engine.js";

describe("OneReply Baseline Engine — Unit & Regression Test Suite", () => {
  describe("1. Question Post Detector (isQuestionPost)", () => {
    it("should identify explicit question marks", () => {
      assert.equal(isQuestionPost("What do you think about this?"), true);
      assert.equal(isQuestionPost("Is this the best framework?"), true);
    });

    it("should identify interrogative lead words without explicit punctuation", () => {
      assert.equal(isQuestionPost("what would ASI look like"), true);
      assert.equal(isQuestionPost("how to scale Postgres to 100k users"), true);
      assert.equal(isQuestionPost("why does everyone hate CSS"), true);
      assert.equal(isQuestionPost("if AGI arrives in 2027 what happens to software"), true);
      assert.equal(isQuestionPost("can anyone explain this error"), true);
      assert.equal(isQuestionPost("do you prefer monorepos or polyrepos"), true);
    });

    it("should treat excited disbelief as a statement, not a question", () => {
      assert.equal(isQuestionPost("wtfff ???!! its free?? skinsui.dev"), false);
      assert.equal(isQuestionPost("no way this is free!!"), false);
      assert.equal(isQuestionPost("anyone tried this?"), true);
      assert.equal(isQuestionPost("Is this real?"), true);
    });

    it("should return false for pure statements", () => {
      assert.equal(isQuestionPost("Just deployed v2 to production."), false);
      assert.equal(isQuestionPost("Shipping fast is the only moat in SaaS."), false);
      assert.equal(isQuestionPost(""), false);
      assert.equal(isQuestionPost(null), false);
    });
  });

  describe("2. Deterministic Anti-AI Linter (lintReply)", () => {
    it("should eliminate em dashes (—), en dashes (–), and double hyphens (--)", () => {
      const input = "Good design is invisible—it solves the problem without shouting.";
      const cleaned = lintReply(input);
      assert.equal(cleaned.includes("—"), false);
      assert.equal(cleaned.includes("–"), false);
      assert.equal(cleaned.includes("--"), false);
      assert.equal(cleaned, "Good design is invisible, it solves the problem without shouting.");
    });

    it("should strip markdown fences, surrounding quotes and brackets", () => {
      const input = '```json\n"["The bottleneck was never the database, it was the ORM."]"```';
      const cleaned = lintReply(input);
      assert.equal(cleaned.startsWith("`"), false);
      assert.equal(cleaned.startsWith('"'), false);
      assert.equal(cleaned.startsWith("["), false);
      assert.equal(cleaned.endsWith("]"), false);
      assert.equal(cleaned.endsWith('"'), false);
      assert.equal(cleaned, "The bottleneck was never the database, it was the ORM.");
    });

    it("should eradicate AI staging and throat-clearing formulas", () => {
      const inputs = [
        "At its core, distribution is more critical than code.",
        "Here's the thing: nobody cares about your tech stack.",
        "Let that sink in: 90% of code is plumbing.",
        "The reality is: customers pay for solved headaches.",
        "In a world where compute is free, taste is the differentiator.",
      ];
      for (const str of inputs) {
        const cleaned = lintReply(str);
        assert.equal(/^(at its core|here's the thing|let that sink in|the reality is|in a world where)/i.test(cleaned), false);
      }
    });

    it("should eradicate 'not just X, but Y' rhetorical patterns", () => {
      const input = "It's not just about speed, it's about developer sanity.";
      const cleaned = lintReply(input);
      assert.equal(/not just/i.test(cleaned), false);
      assert.equal(cleaned, "speed and developer sanity.");
    });

    it("should scrub hollow praise openers", () => {
      const input = "Great post! The real bottleneck is caching layer invalidation.";
      const cleaned = lintReply(input);
      assert.equal(cleaned.startsWith("Great post!"), false);
      assert.equal(cleaned, "The real bottleneck is caching layer invalidation.");
    });

    it("should scrub banned AI buzzwords (delve, tapestry, game-changer, etc.)", () => {
      const input = "Let's delve into this game-changer in the evolving landscape.";
      const cleaned = lintReply(input);
      assert.equal(/\bdelve\b/i.test(cleaned), false);
      assert.equal(/\bgame-changer\b/i.test(cleaned), false);
      assert.equal(/\bevolving landscape\b/i.test(cleaned), false);
    });

    it("should handle emoji constraints strictly", () => {
      // allowEmoji: false should purge all pictographic emojis
      const withEmoji = "Spot on 😭 this hits home 💀";
      const stripped = lintReply(withEmoji, 280, "", false);
      assert.equal(/[\p{Extended_Pictographic}]/u.test(stripped), false);
      assert.equal(stripped, "Spot on this hits home");

      // allowEmoji: true should strip default hype emojis (✨, 🚀, 🤝) unless in user take
      const hype = "We are launching this week! ✨🚀🤝";
      const deHyped = lintReply(hype, 280, "no hype here", true);
      assert.equal(deHyped.includes("✨"), false);
      assert.equal(deHyped.includes("🚀"), false);
      assert.equal(deHyped.includes("🤝"), false);

      // allowEmoji: true should PRESERVE natural human emojis (e.g. 😭, 💀, 🫡)
      const natural = "Running a migration on Friday evening 🫡😭";
      const preserved = lintReply(natural, 280, "", true);
      assert.equal(preserved.includes("🫡"), true);
      assert.equal(preserved.includes("😭"), true);
    });

    it("should strip forced skeptical punchlines and stock cliches", () => {
      const cleaned = lintReply("free skins?? nothing is ever free on the internet 😅 what's the catch");
      assert.equal(/what'?s the catch/i.test(cleaned), false);
      assert.ok(cleaned.length > 20);

      const tooGood = "the whole site is free and fast, it sounds too good to be true";
      assert.equal(/too good to be true/i.test(lintReply(tooGood)), false);
    });

    it("should enforce Question Post safeguard (zero counter-questions)", () => {
      const responseToQuestion = "The real cost is in context switching. What tools are you using to manage it?";
      // isPostQuestion = true, allowQuestion = false
      const cleaned = lintReply(responseToQuestion, 280, "", true, true, false);
      assert.equal(cleaned.includes("?"), false);
      assert.equal(cleaned, "The real cost is in context switching.");
    });

    it("should allow question marks if user explicitly selected question tactic", () => {
      const responseWithTactic = "The real cost is in context switching. What tools are you using to manage it?";
      // isPostQuestion = true, allowQuestion = true
      const cleaned = lintReply(responseWithTactic, 280, "", true, true, true);
      assert.equal(cleaned.includes("?"), true);
    });

    it("should clamp text to max length cleanly at sentence or word boundary", () => {
      const longText = "First sentence is punchy. Second sentence adds vital context. Third sentence goes way over the character limit and should be safely truncated.";
      const clamped = lintReply(longText, 65);
      assert.ok(clamped.length <= 65);
      assert.ok(clamped.endsWith(".") || !clamped.includes("truncated"));
    });
  });

  describe("3. Novelty & Freshness Scorer (calculateNovelty)", () => {
    it("should return 100 for first generation (no previous drafts)", () => {
      const score = calculateNovelty("A completely fresh reply for this post.", []);
      assert.equal(score, 100);
    });

    it("should score lower when candidate reply heavily overlaps with prior drafts", () => {
      const previous = [
        "The bottleneck is always the database connection pool in serverless.",
      ];
      const identical = "The bottleneck is always the database connection pool in serverless.";
      const lowNoveltyScore = calculateNovelty(identical, previous);
      assert.ok(lowNoveltyScore <= 60, `Score was ${lowNoveltyScore}, expected <= 60`);
    });

    it("should apply a 12-point penalty if opening word repeats previous draft opener", () => {
      const previous = ["Honestly the biggest issue is cold starts."];
      const sameOpener = "Honestly we solved this by keeping pools warm.";
      const differentOpener = "Keeping pools warm solved this completely.";

      const scoreSame = calculateNovelty(sameOpener, previous);
      const scoreDiff = calculateNovelty(differentOpener, previous);
      assert.ok(scoreDiff > scoreSame, `Different opener (${scoreDiff}) should score higher than same opener (${scoreSame})`);
    });

    it("should keep scores bounded between 50 and 100", () => {
      const score = calculateNovelty("totally repetitive sentence", [
        "totally repetitive sentence",
        "totally repetitive sentence",
      ]);
      assert.ok(score >= 50 && score <= 100);
    });
  });

  describe("4. Composite Prompt Assembly (assembleReplyPrompt)", () => {
    it("should assemble a complete, valid structured prompt", () => {
      const result = assembleReplyPrompt({
        post: "If AGI can think like a Human. What would ASI look like?",
        postAuthor: "Chandu",
        authorHandle: "chanduuu_cs",
        cardTitle: null,
        linkDomain: null,
        hasLink: false,
        hasImage: false,
        take: "It would probably optimize for goals we cannot even conceptualize",
        userProfile: "Casual, witty, short sentences, zero corporate speak.",
        tone: "Sharp",
        length: "Short",
        allowEmoji: true,
        useMyVoice: true,
        tactic: "auto",
        previousDrafts: ["First draft opened with Probably..."],
      });

      assert.ok(result.prompt.includes('POST by Chandu (@chanduuu_cs): "If AGI can think like a Human. What would ASI look like?"'));
      assert.ok(result.prompt.includes("USER POINT (MANDATORY): Express or build directly on:"));
      assert.ok(result.prompt.includes("USER VOICE PROFILE:"));
      assert.ok(result.prompt.includes("QUESTION POST RULE:"));
      assert.ok(result.prompt.includes("AVOID REPEATING:"));
      assert.ok(result.prompt.includes("OUTPUT FORMAT:"));
      assert.ok(result.isPostQuestion === true);
      assert.equal(result.maxLen, 140);
    });

    it("should assemble parent context and link context when present", () => {
      const result = assembleReplyPrompt({
        post: "Check out our new benchmarking results",
        postAuthor: "Dan",
        authorHandle: "dev_dan",
        parentContext: '@dev_dan: "We tested 10 different vector stores"',
        linkDomain: "github.com",
        cardTitle: "Open-source benchmarks",
        hasLink: true,
        tone: "Pro",
        length: "Medium",
        allowEmoji: false,
      });

      assert.ok(result.prompt.includes("CONVERSATION CONTEXT: This post is replying to @dev_dan:"));
      assert.ok(result.prompt.includes('LINK CONTEXT: github.com ("Open-source benchmarks")'));
      assert.ok(result.prompt.includes("EMOJI: Strictly zero emojis."));
      assert.equal(result.isPostQuestion, false);
      assert.equal(result.maxLen, 215);
    });

    it("should require the reply to mention a shared link", () => {
      const result = assembleReplyPrompt({
        post: "wtfff ???!! its free?? skinsui.dev",
        linkDomain: "skinsui.dev",
        hasLink: true,
        tone: "Friendly",
        style: "Plain",
        length: "Short",
      });

      assert.ok(result.prompt.includes("LINK CONTEXT: skinsui.dev"));
      assert.ok(result.prompt.includes("make it clear you noticed it"));
      assert.ok(result.prompt.includes("No joke, sarcasm, or punchline"));
      assert.equal(result.isPostQuestion, false);
    });
  });

  describe("5. Strategic Dial Resolvers", () => {
    it("should resolve length constraints correctly", () => {
      const shortQ = resolveLengthConstraints("Short", true);
      assert.equal(shortQ.maxLen, 140);

      const shortS = resolveLengthConstraints("Short", false);
      assert.equal(shortS.maxLen, 160);

      const full = resolveLengthConstraints("Full", false);
      assert.equal(full.maxLen, 270);
    });

    it("should resolve tone instructions and enforce zero counter-questions for questions", () => {
      const toneForQuestion = resolveToneInstruction("Sharp", true);
      assert.ok(toneForQuestion.includes("ZERO counter-questions."));

      const toneForStatement = resolveToneInstruction("Sharp", false);
      assert.ok(!toneForStatement.includes("ZERO counter-questions."));
    });

    it("should resolve tactic instructions", () => {
      assert.ok(resolveTacticInstruction("value_first").includes("Value first"));
      assert.ok(resolveTacticInstruction("curiosity").includes("Curiosity"));
      assert.equal(resolveTacticInstruction("auto"), "");
    });
  });
});
