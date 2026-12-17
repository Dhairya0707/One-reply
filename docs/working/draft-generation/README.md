# OneReply draft generation implementation guide

**Local implementation update · 14 December 2026**

The numbered sections below preserve the original plan. The boxes are review tasks, not a live progress tracker. Start review with the four cleanup checks, which now pass. The baseline descriptions and failure examples refer to the previous version.

| Area | Implemented locally | Remaining verification |
|---|---|---|
| Cleanup and history | Content-preserving cleanup, immediate editable replies, per-revision angle and Clear saved angle | Test rapid account changes and cancellation on real Chrome |
| Prompt and quality | Version 6 prompts, question tactics, Unicode novelty, quality flags | Run the paired human evaluation |
| Repair | Optional alternate-provider retry on an exact repeated generation, capped at one additional provider attempt after a successful first attempt | Keep disabled until reviewing quality, cost and quota behavior |
| Memory and latency | Unicode memory ranking, concurrent voice, memory, video and web lookups | Measure representative live latency and review personalization across languages |

The API switch `REPLY_REPAIR_ENABLED` must equal the string `true` to enable duplicate repair. Leave it unset to disable. A failed optional repair keeps the first valid draft. The existing empty-output failover remains separate. No new storage or edit tracking was added.

The goal is a reply the user can insert with minimal editing, without losing their point, inventing experience or spending a second credit. Keep the normal path to one generation call. Preserve manual review before posting.

## Follow one request

All paths below are relative to the repository root. Search for the function names when line numbers change.

| Step | Where to look | What crosses the boundary |
|---|---|---|
| Read the selected X post | `extension/content.js`, `extension/core/post-context.js` → `replyContextPayload` | Selected post ID and text, parent, quote, comments, timestamp, link and media fields |
| Build the request | `extension/sidepanel.js` → `renderPost`, `generateReply`, `refineDraft` | Post revision, user take, controls and up to four previous drafts |
| Send or cancel | `extension/service-worker.js` → `beginDraftRequest`, `buildMediaFields`, `GENERATE_REPLY`, `REFINE_REPLY` | Authenticated JSON with an idempotency key. Check both message handlers when changing a field |
| Admit and enrich | `apps/api/src/routes/generate.ts`, `refine.ts` | Validate input, check entitlement, reserve quota, load voice and memory, resolve optional video and web context |
| Build instructions | `apps/api/src/engine.ts` → `assembleReplyPrompt`, plus the separate prompt in `routes/refine.ts` | Selected post, source boundaries, intent, voice, constraints and output format |
| Call providers | `apps/api/src/services/ai.ts` → `executeGeneration`, `apps/api/src/providers/{groq,nvidia}.ts` | Groq usually goes first. NVIDIA can lead for video or large web prompts. Either provider can be a fallback |
| Validate and account | `services/ai.ts` → `shapeReply`, `lintReply`, `calculateNovelty`, then `services/accounting.ts` | Parsed text and metadata, per-attempt telemetry, one settled request or released reservation |
| Review and insert | `extension/sidepanel.js` → `commitDraftToHistory`, `insertReply`, then `extension/content.js` | Editable draft, output ID for feedback, target post ID and insertion confirmation. The user sends on X |

The custom edit path uses `preserveDraft` and bypasses the generation linter. Preset refinements still use the linter. The separate composer enhancement route in `apps/api/src/routes/enhance.ts` shares the provider service. Keep its tests green.

## Local setup and baseline

Use Node 24 and npm from the repo root. If dependencies are missing, run `npm ci` in each package with a lockfile. Use mocked providers and synthetic posts for development. No live X account or provider key is needed for the checks below.

```sh
(cd apps/api && npm test && npm run typecheck)
(cd extension && npm test)
git diff --check
```

The review snapshot passed 81 API tests and 79 extension tests. These counts describe that snapshot only. The direct checks below exposed gaps in coverage. There is no measured production latency or human quality baseline yet.

## PR 1 · Preserve the writer's words

- [ ] Run this from the repo root. Each row should eventually print PASS. The pre-change baseline produced four failures.

```sh
cd apps/api
node --import tsx --input-type=module <<'JS'
import { lintReply } from "./src/services/ai.ts"
for (const input of [
  "Which features do you use?",
  "These features saved me time.",
  "I shipped 2–3 features a week.",
  "Try git log --oneline",
]) {
  const actual = lintReply(input)
  console.log(actual === input ? "PASS" : "FAIL", { input, actual })
}
JS
cd ../..
```

- [ ] Create `apps/api/tests/reply-cleanup.test.mjs` using `node:test` and `node:assert/strict`. Turn each row into an equality assertion. Run `node --import tsx --test tests/reply-cleanup.test.mjs` inside `apps/api` before touching the implementation.
- [ ] In `lintReply`, remove unconditional word substitutions and deletions that change meaning. The global replacement of “features” with “has” turns “Which features do you use?” into “Which has do you use?”. Replacing all double hyphens and en dashes corrupts commands and ranges. Put style preferences in the prompt.
- [ ] Keep intentional cleanup of provider wrappers, whitespace, emoji settings and length enforcement. Test quoted speech, code flags, URLs, decimals, a Hindi sentence, emoji sequences and text at the length boundary. Preserve meaningful punctuation and avoid splitting a Unicode character.
- [ ] Exercise `shapeReply` through mocked `executeGeneration`, following `apps/api/tests/reply-context.test.mjs`. Cover a two-line reply whose first line exceeds 15 characters. The current first-line cutoff can lose the conclusion. Keep real content while excluding metadata labels. Missing or blank REPLY in tagged output must still take the existing empty-output path.

**Done when** all four examples survive exactly, malformed responses never surface as drafts, and preset and custom edit tests pass. No additional model calls in this PR.

## PR 2 · Keep intent and history stable across retries

- [ ] Reproduce with “Postgres saved me twice”. Submit it as an angle, wait for the field to clear, then regenerate. Inspect the second mocked `GENERATE_REPLY` payload. Today the cleared field can drop the original `take`.
- [ ] Keep the last successful generation angle in panel memory for the current account and post. Capture the submitted value before sending. Update it only after the matching response succeeds. An explicit new angle replaces it. Give users a clear way to discard a saved angle. Never use a refinement such as “shorter” as the next take.
- [ ] Store the angle alongside its history entry so undo and redo restore the right intent. Send the most recent four drafts through the selected history index. Exclude undone future revisions. Reset on post change, account change and sign-out. Keep this state out of persistent storage.
- [ ] In `generateReply`, the response currently releases `isDrafting` before the word animation finishes. Make the full reply the authoritative value once, and animate only its presentation. Guard both generation and refinement callbacks and timers by request and post revision. Reuse the cleanup pattern in `refineDraft`. A late response must never overwrite an edit or a different post.
- [ ] Add extension tests for success, failure, cancellation, rapid post switching, undo followed by regeneration, repeated clicks and switching accounts. Use mocked Chrome APIs as in `extension/tests/usage-cache.test.mjs`. Extract a small pure state helper if loading the whole panel makes the test brittle.

**Done when** regenerate preserves the point, a deliberate reset drops it, and no partial or stale reply can be copied, refined, inserted or attached to feedback.

## PR 3 · Make each prompt internally consistent

- [ ] In `engine.ts`, determine one response goal before assembling instructions. Use the selected post and the user's explicit take. Keep parent, quote, comments, web snippets and attached text separate from user instructions. Keep context and voice switches effective.
- [ ] Resolve contradictions in one place. A genuine question normally needs an answer. If the user explicitly requests a follow-up question, allow it after the answer. Make `postRule`, tone, tactic and the `allowQuestion` passed to the linter agree. Test both `question` and `curiosity` tactics. Avoid hard-coded instructions about a particular anecdote or famous example.
- [ ] Preserve the existing six output labels until parser and route tests cover a replacement. Keep the normal path single-pass. Review the separate refine prompt for the same conflicts. For custom edits, preserve facts, certainty, tense, numbers and requested formatting.
- [ ] Build prompts for the [evaluation cases](evaluation.md). Test the active instructions and source boundaries. Use human review for the resulting prose. Increment the relevant prompt version in the routes when behavior changes.

**Done when** each case has one coherent goal, existing reply-context tests still protect the original intent, and the paired review shows no new factual or attribution failures.

## PR 4 · Detect poor results before spending more credits

- [ ] Fix `calculateNovelty` in `services/ai.ts`. Today an exact repeat of “Same here” or “यह अच्छा है” scores 100, and an exact longer English repeat scores 50. Check normalized equality before the short-text shortcut. Use Unicode-aware tokens and compare each previous draft separately. Proposed scale is 0 for an exact repeat and 100 for no overlap. Treat no history as unmeasured in reporting. Document the change for consumers of `freshness`.
- [ ] Implement a pure validator returning reason codes. Start with blank text, leaked metadata, exact duplicate on regenerate and length overflow before truncation. Test each in isolation. A punctuation-only custom edit can be valid. Keep subjective judgments such as humor and invented experience in the human evaluation.
- [ ] First observe reason counts without changing what users receive. Then trial at most one targeted repair for an invalid result behind a default-off switch. Reuse the existing empty-output fallback budget. Never loop or repair a cancelled request. If a valid first draft is merely similar, return it. If no usable draft remains, give a retryable error and release quota.
- [ ] Cover reservation, cancellation, provider failure, successful repair and duplicate request IDs in `apps/api/tests/accounting.test.mjs` and route tests. One logical request gets one output ID and at most one credit charge. Record each provider attempt separately. Keep attempt inputs, raw prompts and model reasoning out of new client fields and logs. Review the existing generation response spread before adding internal fields.

**Done when** a mocked repair cannot double-charge, retries are bounded and disabling repair restores the original provider path.

## PR 5 · Improve personalization with existing signals

- [ ] Read `apps/api/src/services/reply-memory.ts`, `reply-memory-learning.ts`, `reply-memory-adaptive.ts` and `routes/feedback.ts`. Trace a rating from its output ID to a preference. Retain opt-in, manual preferences, evidence thresholds, removals, account isolation and comparison groups.
- [ ] Start with Unicode-aware matching in `memoryTerms`. Test relevant preferences across languages, stable tie-breaking and the existing six-item, 200-byte prompt budget. Use `apps/api/tests/reply-memory.test.mjs`.
- [ ] Test conflicting guidance. An explicit take wins over a learned habit. Disabling voice removes profile and custom guidance. Disabling memory removes learned preferences. Test those switches independently.
- [ ] Keep raw example retrieval and learning from edit history as separate proposals. `prepareVoiceProfile` intentionally excludes the Voice Examples section. Insertion does not prove that somebody posted or liked the reply. Before collecting new signals, specify consent, storage, deletion, export and how a user can undo learning.

**Done when** existing preference controls still work, and no new raw draft, post or edit history is stored.

## PR 6 · Reduce time to an editable draft

- [ ] Measure from user action to editable text. Include panel animation, network, quota reservation, profile lookup, memory, optional video and web work, provider attempts and settlement. Current route timing starts after some of that work. Record durations and reason codes only.
- [ ] After authorization and quota checks, overlap independent reads in `generate.ts` and `refine.ts`. Inspect dependencies first. Keep optional context failures isolated. Preserve existing entitlement checks and never request disabled web or media work.
- [ ] Check provider inputs on video fallback. The Groq call receives images and text while the NVIDIA call can also receive video. When the clip is unavailable, limit claims to available captions, frames or text. Test a video with no supporting context.
- [ ] Test timeouts, aborts and enrichment errors after reservation. Ensure every admitted request reaches one terminal state. Compare identical fixtures before and after. Consider real streaming separately only if measured delays still justify the additional cancellation and partial-output handling.

**Done when** the PR reports median and 95th-percentile time, sample size, fallback rate, calls per draft and errors for comparable runs. Label mocked timings separately from live results.

## Handoff and rollback

For each PR, paste the [review record](evaluation.md#review-record) into the description. Run both package suites and the API type check. Use a test account or mocks for the panel walkthrough. Keep the first release limited to reviewed changes. If stale drafts, incorrect charges or invented claims appear, halt the rollout, disable the new optional path or revert the isolated PR, and retain a synthetic regression case. Keep unrelated website and panel styling changes out of these commits.
