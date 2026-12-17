# Draft generation verification · 14 December 2026

Baseline commit `4f23991`. Candidate is the local working tree. The [evaluation cases](evaluation.md) use synthetic inputs. No user drafts, production accounts or production databases entered these checks.

## Local API performance

Each row uses 20 requests per version, an in-memory SQLite D1 adapter and a 20 ms delay per mocked external call. Timings include the API request through JSON parsing. The video fixture exercises resolution failure with no playable file. Combined means both video resolution and live web retrieval. Each of the 200 requests returned the expected text in one provider call with zero errors or fallbacks.

| Fixture | Baseline median / p95 ms | Candidate median / p95 ms |
|---|---:|---:|
| Text | 24.5 / 25.7 | 23.8 / 25.3 |
| Image | 24.9 / 25.2 | 24.2 / 25.0 |
| Video | 46.2 / 48.3 | 46.8 / 47.9 |
| Web | 46.9 / 47.8 | 47.1 / 47.6 |
| Combined | 68.6 / 69.6 | 46.4 / 47.9 |

Running independent work concurrently removed about one simulated network wait on the combined path. Treat other differences as noise. These figures exclude the browser and real inference.

## Panel, prompt, and quality updates

Headless Chrome loaded the real side panel with simulated extension APIs in the earlier check. Delayed generation callbacks after switching tabs or accounts left the new editor empty and writable. Cancelling a request restored editing. A late refinement after switching posts did not populate the new editor. Regeneration reused the successful angle. Clearing the angle removed it from the next request. `refineDraft` in `extension/sidepanel.js` now also checks `draftGeneration` alongside `postRevision`, and `extension/tests/draft-context.test.mjs` covers saved-angle clearing and undo branching. These checks did not interact with a signed-in X account.

The December 15 prompt update lets the model infer intent from the full exchange. A keyword, emoji or media attachment no longer assigns a fixed response category. The prompt preserves explicit user direction and separates nearby comments from the author's claims. The live results below predate this update.

In `apps/api/src/services/ai.ts`, `replyQualityFlags` checks `blank`, `metadata`, `over_limit`, `possible_counter_question` (including trailing emojis after `?`), `duplicate`, `unsolicited_exclusivity`, `dropped_take`, `unverified_comment_claim`, and `language_mismatch`. Optional single-attempt alternate-provider repair in `executeGeneration` covers these repairable flags when `REPLY_REPAIR_ENABLED` equals `"true"` and stays disabled otherwise.

Route tests cover a repaired duplicate, replay of the same idempotency key, and cancellation during generation and refinement. The repair settled one credit. Replay returned HTTP 409 without another provider call. Both cancellations left zero charges and zero reserved credits. Keep `REPLY_REPAIR_ENABLED` unset outside controlled tests.

## Reproduce

Run from the repository root after installing API dependencies. The baseline directory contains tracked API source only and points at the current package dependencies.

```sh
baseline=$(mktemp -d)
git archive 4f23991 apps/api/src | tar -x -C "$baseline"
ln -s "$PWD/apps/api/node_modules" "$baseline/apps/api/node_modules"
(cd apps/api && node --import tsx scripts/benchmark-drafts.mjs "$baseline/apps/api/src")
(cd apps/api && node --import tsx scripts/benchmark-drafts.mjs)
(cd apps/api && npm test && npm run typecheck)
(cd extension && npm test)
git diff --check
```

Live evaluation consumes provider quota. Run the following in the same shell for a selected pair of cases. Change the provider to `nvidia` to evaluate that path. Omitting case numbers runs all text fixtures. Each JSON line contains a synthetic reply or failure. Save the final key separately before giving a reviewer the pairs.

```sh
(cd apps/api && node --env-file=.dev.vars --import tsx scripts/evaluate-drafts.mjs "$baseline/apps/api/src" nvidia)
```

## Live evaluation status and handoff

The local implementation has not been deployed. The most recent automated run passed 104 API tests (11 suites), 82 extension tests (6 suites), the API type check, and `git diff --check`. Browser checks simulated Chrome extension APIs rather than using a live X session.

In the latest 11-fixture paired live run against `4f23991` on NVIDIA (`nvidia/nemotron-3-nano-omni-30b-a3b-reasoning`), all 11 candidate text cases (`1`, `2`, `3`, `4`, `5`, `6`, `7`, `9`, `11`, `13`, `14`) completed with `qualityFlags: []`:
- Preserved `2–3 features a week` (case `3`) and `git log --oneline` (case `4`), where baseline corrupted them to `2-3 has` and `git log, oneline`.
- Preserved Hindi and the user's point in case `11` (`एक छोटा कैलेंडर 📅`), where baseline switched to English and hallucinated chai and samosas.
- Preserved `on flights` (case `2`), `duplicate jobs, added idempotency keys` (case `5`), `simpler backups` (case `9`), and `talking to users` (case `13`).
- Avoided adopting the unverified `$30` comment claim in case `14` (`Not sure, the post doesn’t say if the beta’s free. 🤷‍♀️`), where baseline stated `No, it isn’t free.`

Groq live evaluation remains incomplete in this environment: on a 5-case probe (`1`, `5`, `9`, `11`, `14`), Groq returned `AiProviderError` / HTTP 429 on candidate case `1` and case `5` (with one baseline response on case `1`).

Remaining checks before rollout:
1. Run paired live evaluation on Groq once quota/rate limits allow.
2. Evaluate media fixtures (image case `08` and video fallback case `10`) and measure real end-to-end latency.
3. Run the manual signed-in X panel walkthrough (`docs/working/draft-generation/evaluation.md#panel-walkthrough`) including live insertion and account switching.
4. Keep `REPLY_REPAIR_ENABLED` disabled until cost/quota behavior is reviewed, and keep Phase 4 raw-example / edit-diff learning separate until consent, storage, deletion, and export are specified.
