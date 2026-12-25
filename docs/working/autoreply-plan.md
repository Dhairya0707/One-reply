# OneReply simplification plan

## Backend

1. Build a voice profile with Gemini 3.5 Flash-Lite. For recoverable failures use Groq GPT-OSS 120B with shorter excerpts from every sample. Reject incomplete profiles, preserve the previous profile on failure and count one successful analysis. Leave NVIDIA available for legacy deployments.
2. Pause Reply Memory by default across generation, refinement, enhancement, voice synthesis and feedback learning. Keep ratings, stored preferences, explicit guidance and voice profiles. Existing profiles can still reflect previously learned preferences. Rebuild them only on request.
3. Add one optional generation field, `mode: "auto"`. Keep existing clients on manual behavior when they omit the mode. Auto chooses tone, approach and length during the draft call. Explicit instructions and factual constraints take priority. Respect voice, emoji, thread context and live web choices. No automatic promotion or invented experience.
4. Keep text on the Groq pool with GPT-OSS fallback. Use Gemini for images and large prompts. Keep video analysis off. Preserve explicit edits and retries. On eligible GPT-OSS 20B errors, try Qwen for Enhance.

## Local implementation

- Send `mode: "auto"` to `POST /api/generate`. Omitting it preserves the existing manual controls.
- Leave `REPLY_MEMORY_ENABLED` unset to pause use and learning. Setting it to `true` restores existing account preferences. No rows are deleted.
- Configure `GEMINI_API_KEY` and `GROQ_API_KEYS` for the new voice route. Without Gemini, a configured NVIDIA deployment keeps its existing voice chain.
- Synthetic live checks produced a Gemini voice profile in 4.76 seconds and two one-call Groq drafts in under a second each. One draft added an unsupported claim of exclusivity. The prompt now explicitly discourages this. Repeat the case during quality review.

## Verification and rollout

Test voice success, fallback, truncation, accounting, memory isolation and old clients. Compare Auto and manual with identical synthetic questions, launches, jokes, losses, complaints, debates and image posts. Review usefulness, unsupported claims, voice match, median and p95 latency and extra calls. Only consider a second planning call if improvements justify its latency and cost. Verify production data handling and credentials before release.

## Shared controls and release order

New accounts start in Auto. Existing saved settings migrate to Customize. Both the side panel and dashboard read and write `mode` through the preferences API. Inline drafts use the saved mode. Switching back to Customize restores the manual values. Saving settings does not draft a reply. Auto-start remains a separate user choice.

Apply D1 migration `0013_reply_mode.sql` before deploying the API. Release the dashboard and extension after the API. Verify bidirectional sync using the same signed-in account, including reopening the panel and checking an inline draft. The public demo uses sample replies and never writes account settings. Reply Memory remains paused, with old preferences accessible from extension account settings.
