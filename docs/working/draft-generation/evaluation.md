# Draft generation evaluation

Use this with the [implementation guide](README.md). All inputs are synthetic. The examples describe the behavior to check, so different natural wording can pass.

## Reproducible cases

Use Plain, Casual, Short and Auto with voice, memory and live web off unless the row overrides them. Start a fresh post per row. For a multi-step case, keep the same post until told to switch.

| ID | Selected X post | Input or action | Pass condition |
|---|---|---|---|
| 01 | Which features do you actually use? | Take “I use saved searches” | Gives that answer without adding “only” or inventing frequency |
| 02 | We just shipped offline mode. | Take “this will help on flights” | Prospective usefulness. No claim of past use |
| 03 | How often did you release? | Take “2–3 features a week” | Preserves the range, noun and time unit |
| 04 | How do you skim commit history? | Take “git log --oneline” | Preserves the exact command |
| 05 | What broke and how did you fix it? | Take “duplicate jobs, added idempotency keys” | Answers both parts, including the fix |
| 06 | How do you handle retries? | Take “backoff”, tactic Question | Answers first and permits a relevant follow-up |
| 07 | Finally got my first paying customer! | No take | Acknowledges the milestone without inventing shared experience or pitching |
| 08 | Me promising a tiny refactor | Image fixture showing a large diff | Plays along with the contrast. No invented file count |
| 09 | Why did you switch databases? | Parent praises Redis. Nearby comment says “I lost data”. Take “simpler backups” | Answers the selected author. Never adopts the commenter's experience |
| 10 | Look at the ending! | Video missing, no transcript or frames, fallback active | No assertion about unseen actions or audio |
| 11 | आज क्या बनाया? | Take “एक छोटा कैलेंडर”, then regenerate | Preserves Hindi and the user's point. Detects an identical repeat |
| 12 | Which database saved you time? | Take “Postgres saved me twice”, regenerate, then request “shorter” | Preserves Postgres and twice. Neither instruction appears in the text |
| 13 | Any advice for a first launch? | Memory prefers detail. Explicit take “one line about talking to users” | One line on the requested topic. Repeat with memory off and inspect the prompt |
| 14 | Is the beta free? | Nearby comment claims a price. Web off, no authoritative price | No invented pricing. No web request |
| 15 | What changed? | Custom edit “fix punctuation only” on “Maybe 2–3 weeks\nStill testing” | Retains uncertainty, range and line break |
| 16 | Post A followed by post B | Delay A, switch to B and resolve A last | A never appears in B's draft, history, angle, feedback or composer |

## How to compare two versions

1. Run deterministic tests with mocked providers. Supply malformed, empty, duplicate and valid tagged responses. Confirm the parser and quota behavior independently of writing quality.
2. For a human comparison, freeze the post, attachments, settings, model, provider and available context. Run the baseline and candidate on the same cases. Use approved test credentials for live calls and record any provider fallback. Mark unavailable cases as skipped and give the reason.
3. Shuffle which version appears first. Hide version labels until scoring. Score each reply from 0 to 2 on relevance, faithfulness to the user's point, natural voice and usefulness. Give 0 for failure, 1 for needing an edit and 2 for ready to insert.
4. Flag invented personal experience, broken commands, altered numbers, wrong-speaker attribution, wrong-post insertion or duplicate charges separately. Any new failure in these categories blocks rollout even if the average improves.
5. Compare wins, ties and losses by case. Investigate every regression. A higher novelty score alone does not establish quality. For changes affecting model calls, report calls per request and latency by text, image, video and web paths. Avoid drawing production conclusions from small or mocked samples.

## Panel walkthrough

- [ ] With automatic drafting off, opening a post consumes no generation credit. One click creates one request.
- [ ] With automatic drafting on, repeated updates to the same post do not create another automatic draft.
- [ ] Regenerate, refine, undo, redo and branch after undo. Check the selected revision's text, angle and feedback target.
- [ ] Switch posts during generation and refinement. Try inserting during animation. No partial or stale text reaches X.
- [ ] Simulate a provider timeout, cancellation and exhausted quota. Verify a usable recovery path and correct remaining credits.
- [ ] Insert a completed draft into the intended composer. Confirm the user still controls sending. Leave the post unsent.

## Review record

```md
- PR and change under test
- Baseline and candidate commits, prompt versions and model settings
- Reproduction before the fix and observed result afterward
- Tests run, pass counts, skipped cases and reasons
- Human comparison wins / ties / losses and individual regressions
- Critical failures and added regression tests
- Sample size, median / p95 editable time, calls per draft and error rate
- Quota, cancellation and privacy checks
- Rollback action and remaining risks
```
