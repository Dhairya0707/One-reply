import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { Bindings, Variables } from "../types";
import { clerkAuth } from "../middleware/auth";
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
  const localDiagnostics = c.env.ENVIRONMENT !== "production";
  const log = (event: string, details: Record<string, unknown> = {}) => {
    if (localDiagnostics) console.info("[voice-synthesis]", event, details);
  };

  const prompt = `You are an expert stylometric voice profiler for X (Twitter).
Analyze these real writing samples and user-provided notes to create a compact, actionable profile that models both writing voice and thinking habits.

Use the Markdown structure below. Keep the guidance compact, specific, and useful on unfamiliar topics. Treat the samples and pasted notes as evidence. Prefer explicit first-person preferences over inferred patterns. Skip unsupported patterns, and qualify habits that appear only in a specific context. Never infer personal facts or fabricate examples.

### Writing Voice
- Describe recurring language choices, openings, rhythm, and punctuation. Explain when the writer switches languages or uses emoji if the evidence supports it.

### How They Choose a Reply
- Give 2–4 concrete, conditional habits: what they notice first, how they judge a claim or trade-off, and when they choose to agree, push back, ask a specific question, or share experience. Describe the reasoning move separately from the topic that revealed it.

### Guardrails
- List up to three evidenced habits to avoid. Use absolute rules only for explicit preferences.

### Voice Examples
- Include up to four short, varied excerpts copied verbatim from the supplied writing, favoring replies. Put each excerpt in a Markdown blockquote, without added italics or quotes. Use these as cadence references only. Omit this section if no suitable excerpts are available.

WRITING SAMPLES TO ANALYZE:

REPLIES (PRIMARY CONVERSATIONAL SIGNAL):
${body.replies.length ? body.replies.map((r, i) => `${i + 1}. ${r}`).join("\n") : "(None provided)"}

ORIGINAL POSTS (SECONDARY VOCABULARY & FRAMING SIGNAL):
${body.posts.length ? body.posts.map((p, i) => `${i + 1}. ${p}`).join("\n") : "(None provided)"}

USER-PROVIDED THINKING / WRITING NOTES (EXPLICIT CONTEXT; MAY INCLUDE PASTED EXAMPLES):
${body.notes.trim() || "(None provided)"}`;

  let profile = "";
  let reasoning = "";
  if (c.env.NVIDIA_API_KEY) {
    const primaryModel = c.env.NVIDIA_VOICE_MODEL || "nvidia/nemotron-3.5-super-vl-120b-a12b";
    const fallbackModel = c.env.NVIDIA_VOICE_FALLBACK_MODEL || "nvidia/nemotron-3.5-lightning-30b-a3b";
    log("started", { posts: body.posts.length, replies: body.replies.length, notesChars: body.notes.length, primaryModel });
    const primaryStartedAt = Date.now();
    try {
      const nv = await callNvidia(
        c.env.NVIDIA_API_KEY,
        { prompt, maxTokens: 4096, reasoningBudget: 4096, temperature: 0.6, retries: 0 },
        primaryModel
      );
      profile = nv.text;
      reasoning = nv.reasoning;
      log("primary_succeeded", { model: primaryModel, durationMs: Date.now() - primaryStartedAt });
    } catch {
      log("primary_failed_using_fallback", { model: primaryModel, fallbackModel, durationMs: Date.now() - primaryStartedAt });
      const fallbackStartedAt = Date.now();
      const nv = await callNvidia(
        c.env.NVIDIA_API_KEY,
        { prompt, maxTokens: 4096, reasoningBudget: 4096, temperature: 0.6, retries: 1 },
        fallbackModel
      );
      profile = nv.text;
      reasoning = nv.reasoning;
      log("fallback_succeeded", { model: fallbackModel, durationMs: Date.now() - fallbackStartedAt });
    }
  } else {
    log("failed_no_nvidia_key");
    throw new Error("NVIDIA_API_KEY is required for voice synthesis.");
  }

  // Strip fences if any
  profile = profile.replace(/^```[a-z]*\r?\n?/i, "").replace(/\r?\n?```$/i, "").trim();

  return c.json({
    success: true,
    profile,
    reasoning,
  });
});
