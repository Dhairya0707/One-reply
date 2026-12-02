import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { Bindings, Variables } from "../types";
import { clerkAuth } from "../middleware/auth";
import { groqPool } from "../providers/groq";
import { callNvidia } from "../providers/nvidia";

export const voiceRoute = new Hono<{ Bindings: Bindings; Variables: Variables }>();

const updateVoiceSchema = z.object({
  profileMarkdown: z.string().max(20_000).optional().default(""),
  customGuidance: z.string().max(5_000).optional().default(""),
});

const analyzeVoiceSchema = z.object({
  posts: z.array(z.string().max(5_000)).max(40).optional().default([]),
  replies: z.array(z.string().max(5_000)).max(50).optional().default([]),
  notes: z.string().max(5_000).optional().default(""),
});

voiceRoute.get("/api/voice", clerkAuth, async (c) => {
  const userId = c.get("userId");
  const db = c.env.DB;

  if (!db) {
    return c.json({ profileMarkdown: "", customGuidance: "" });
  }

  const row: any = await db
    .prepare(`SELECT profile_markdown, custom_guidance FROM voice_profiles WHERE user_id = ?`)
    .bind(userId)
    .first();

  return c.json({
    profileMarkdown: row?.profile_markdown || "",
    customGuidance: row?.custom_guidance || "",
  });
});

voiceRoute.put("/api/voice", clerkAuth, zValidator("json", updateVoiceSchema), async (c) => {
  const userId = c.get("userId");
  const body = c.req.valid("json");
  const db = c.env.DB;

  if (db) {
    await db
      .prepare(
        `INSERT INTO voice_profiles (user_id, profile_markdown, custom_guidance, updated_at)
         VALUES (?, ?, ?, unixepoch())
         ON CONFLICT(user_id) DO UPDATE SET
           profile_markdown = excluded.profile_markdown,
           custom_guidance = excluded.custom_guidance,
           updated_at = unixepoch()`
      )
      .bind(userId, body.profileMarkdown, body.customGuidance)
      .run();
  }

  return c.json({
    success: true,
    profileMarkdown: body.profileMarkdown,
    customGuidance: body.customGuidance,
  });
});

voiceRoute.post("/api/voice/analyze", clerkAuth, zValidator("json", analyzeVoiceSchema), async (c) => {
  const body = c.req.valid("json");

  const prompt = `You are an expert stylometric voice profiler for X (Twitter).
Analyze these real writing samples and user-provided notes to create a compact, actionable profile that models both writing voice and thinking habits.

CORE MANDATE:
- Prioritize RAW VOICE ANCHORS (cadence, sentence brevity, humor, openers) over lengthy abstract prose.
- Limit abstract tendencies to 5-6 high-impact behavioral bullets total.
- Distinguish direct evidence from tentative inference. Describe thinking as flexible tendencies, never fixed personality claims.
- Infer decision habits from examples: what they notice first, how they assess claims/evidence, what makes them agree or disagree, how they choose an angle, and when they use questions, humor, or personal experience.
- Treat user notes as explicit first-person context. Use pasted posts/replies as behavioral evidence. If they conflict, prioritize explicit notes and flag the profile as editable.
- Do not copy sample topics, assert unsupported biographical facts, or turn tendencies into rigid rules.
- Output strictly clean Markdown without enclosing in code fences or quotes. Keep it high-density.

You MUST use these EXACT section headers:

### Core Persona & Instincts
- [5-6 concise bullets covering: conversational stance, confidence, opener habits, sentence length, and emoji restraint]

### Natural Guardrails
- [3 tight bullets on what they never sound like: corporate speak, generic praise, hollow questions]

### Voice Anchors (Authentic Cadence Mirrors)
Mirror the exact brevity, punchline style, and rhythm of these real replies—never copy their topics:
[Select 6-8 sharpest authentic replies from the samples as blockquotes:
> "[Exact quote]"]

WRITING SAMPLES TO ANALYZE:

REPLIES (PRIMARY CONVERSATIONAL SIGNAL):
${body.replies.length ? body.replies.map((r, i) => `${i + 1}. ${r}`).join("\n") : "(None provided)"}

ORIGINAL POSTS (SECONDARY VOCABULARY & FRAMING SIGNAL):
${body.posts.length ? body.posts.map((p, i) => `${i + 1}. ${p}`).join("\n") : "(None provided)"}

USER-PROVIDED THINKING / WRITING NOTES (EXPLICIT CONTEXT; MAY INCLUDE PASTED EXAMPLES):
${body.notes.trim() || "(None provided)"}`;

  groqPool.initialize(c.env.GROQ_API_KEYS, c.env.GROQ_API_KEY);
  let profile = "";
  let reasoning = "";

  if (groqPool.hasKeys()) {
    try {
      const res = await groqPool.call(
        { prompt, maxTokens: 2048, temperature: 0.7 },
        c.env.GROQ_MODEL || "qwen/qwen3.8-27b"
      );
      profile = res.text;
      reasoning = res.reasoning;
    } catch (err) {
      if (c.env.NVIDIA_API_KEY) {
        const nv = await callNvidia(
          c.env.NVIDIA_API_KEY,
          { prompt, maxTokens: 2048 },
          c.env.NVIDIA_MODEL || "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning"
        );
        profile = nv.text;
        reasoning = nv.reasoning;
      } else {
        throw err;
      }
    }
  } else if (c.env.NVIDIA_API_KEY) {
    const nv = await callNvidia(
      c.env.NVIDIA_API_KEY,
      { prompt, maxTokens: 2048 },
      c.env.NVIDIA_MODEL || "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning"
    );
    profile = nv.text;
    reasoning = nv.reasoning;
  } else {
    throw new Error("No AI provider configured.");
  }

  // Strip fences if any
  profile = profile.replace(/^```[a-z]*\r?\n?/i, "").replace(/\r?\n?```$/i, "").trim();

  return c.json({
    success: true,
    profile,
    reasoning,
  });
});
