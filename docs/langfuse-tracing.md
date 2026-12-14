# Langfuse Tracing Setup (Production)

OneReply uses Langfuse v4 OTLP/HTTP ingestion (`POST /api/public/otel/v1/traces` with `x-langfuse-ingestion-version: 4`) and `POST /api/public/scores` via Cloudflare Workers `executionCtx.waitUntil(...)`, keeping telemetry non-blocking on every request.

## Where Langfuse Is Wired

| Area | File | What It Does |
| :--- | :--- | :--- |
| **Trace ID propagation** | `apps/api/src/index.ts` | Reads incoming W3C `traceparent` via `extractTraceId` (or generates a 32-hex `traceId`) and stores it on Hono context. |
| **Core OTEL & Score emitter** | `apps/api/src/services/observability.ts` | Exports `emitLangfuseMetadata`, `emitLangfuseScore`, `buildOpenAiChatMessagesInput`, `buildAssistantMessageOutput`, `buildReplyMemoryStep`, `buildVideoResolveStep`, `buildLiveWebSearchStep`, and `truncateTelemetryText`. |
| **AI provider orchestration** | `apps/api/src/services/ai.ts` | `executeGeneration` records each Groq / NVIDIA attempt in `TelemetryAttempt[]` with latency, token usage (`input`, `output`, `total`, `reasoning`), `modelParameters`, OpenAI chat messages (with `image_url` / `video_url` parts), assistant outputs, and error status. |
| **Reply generation** | `apps/api/src/routes/generate.ts` | Emits `onereply.generation` traces with `select-reply-memory` (`retriever`), `resolve-x-video` (`tool`), `live-web-search` (`retriever`), and child `generate-response` (`generation`) spans. |
| **Reply refinement** | `apps/api/src/routes/refine.ts` | Emits `onereply.refine` traces with the same typed pre-steps and generation attempts. |
| **Draft enhancement** | `apps/api/src/routes/enhance.ts` | Emits `onereply.enhance` traces with optional `select-reply-memory` retrieval and `generate-response` generation spans. |
| **Voice Studio synthesis** | `apps/api/src/routes/voice.ts` | Emits `onereply.voice_analysis` traces tracking primary NVIDIA Super VL and fallback NVIDIA Lightning attempts as `synthesize-voice` (`generation`) spans. |
| **User feedback scores** | `apps/api/src/routes/feedback.ts` | Emits `user_feedback` numeric scores (`1` = up, `0` = down) via `emitLangfuseScore` tied to `usage_requests.backend_trace_id`. |
| **Admin dashboard metrics** | `apps/api/src/services/adminObservability.ts` | `fetchLangfuseObservability` queries `/api/public/v2/metrics` and `/api/public/v2/observations` for the Admin Observability page. |
| **Tests** | `apps/api/tests/observability-privacy.test.mjs` | Verifies `LANGFUSE_LOG_CONTENT` privacy boundaries, Langfuse v4 root I/O, typed steps, OpenAI message formatting, model parameters, and error levels. |
| **Agent skill** | `.agents/skills/langfuse/SKILL.md` | Installed from `github.com/langfuse/skills` with v4 tracing, CLI, evaluation, and feedback references. |

---

## Trace Structure (Langfuse v4)

Each AI endpoint emits a single trace tree:

```text
onereply.<operation>            (SPAN — root input/output, tags, userId, sessionId, version)
├── select-reply-memory         (RETRIEVER — D1 preference holdout & selection)
├── resolve-x-video             (TOOL — X syndication MP4/GIF asset resolution)
├── live-web-search             (RETRIEVER — optional TinyFish live web lookup)
└── generate-response           (GENERATION — per provider attempt; ERROR on fallback/fail)
```

Key v4 conventions applied:
* **Root I/O:** Business request/response payloads live on the root observation (`langfuse.observation.input` / `langfuse.observation.output`) rather than deprecated `langfuse.trace.input` / `langfuse.trace.output`.
* **Formatted Messages & Multi-modality:** `generation` spans emit OpenAI message arrays (`role: "user"` with `image_url` / `video_url` parts when present) and `{ role: "assistant", content, reasoning_content }` so Langfuse renders the **Messages** tab and attached media.
* **Levels & Parameters:** Every observation sets `langfuse.observation.level` (`DEFAULT` or `ERROR`) and `langfuse.observation.status_message` on failures; generations include `langfuse.observation.model.parameters`, `gen_ai.request.*`, `gen_ai.usage.*`, and `langfuse.observation.usage_details`.

---

## Privacy Control & Production Secrets

Set via Cloudflare Workers secrets on `onereply-api` (`apps/api/src/types.ts` for bindings):

* `LANGFUSE_BASE_URL` — `https://cloud.langfuse.com`
* `LANGFUSE_PUBLIC_KEY` — Langfuse project ID (`OneReply-Prod`)
* `LANGFUSE_SECRET_KEY` — Langfuse project secret key (stored in Wrangler secrets; never commit)
* `LANGFUSE_LOG_CONTENT` — `"true"` to include post/reply payloads, prompts, media URLs, `userId`, `sessionId`, and feedback comments; omit or `"false"` for metadata-only privacy mode.

To update production secrets later:

```bash
cd apps/api
npx wrangler secret put LANGFUSE_PUBLIC_KEY
npx wrangler secret put LANGFUSE_SECRET_KEY
npx wrangler secret put LANGFUSE_BASE_URL
npx wrangler deploy
```
