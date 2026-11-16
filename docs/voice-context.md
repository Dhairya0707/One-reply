# Voice context: intended behavior

## Goal

Collect writing samples once, analyze them once, and reuse a small, editable profile on future reply requests. Avoid shipping a large raw archive with every generation request.

## Sources and limits

- **Posts:** up to 40 original posts authored by the profile owner, collected only from the profile's Posts tab.
- **Replies:** up to 50 replies authored by the profile owner, collected only from the profile's Replies tab (filtered to exclude < 3 word low-signal reactions unless asking a question; tagged with media awareness when reacting to visual parent tweets).
- Keep the two categories separate in storage and in the analysis request. Replies are the primary source for reply habits; posts support wider voice evidence.
- Deduplicate by stable post ID/URL, not text alone, once extraction supports it.
- Do not scan likes, reposts, other accounts, or the general timeline.

## User flow

1. User opens the profile Posts tab and presses Adopt posts, or opens Replies and presses Adopt replies.
2. The extension confirms the selected tab/category before scanning.
3. A small X-page indicator communicates category, progress count, and completion. It must not look like an X post or interfere with the page.
4. Scanning ends at the category cap, at a clear end-of-list condition, or at a strict time/scroll budget. The user can cancel. Always restore the original scroll position.
5. Store samples locally and report separate counts (for example: “20 posts saved; 30 replies saved”). Never silently merge one category into the other.
6. User presses Build/Rebuild. Gemini derives a concise voice profile from available samples. The user can preview, edit, rebuild, or delete it.
7. Future generation receives the compact profile and current post only; raw samples are not sent again unless the user rebuilds.

## Profile contents

Suggested concise fields: overall voice, sentence length/rhythm, vocabulary, tone, humor/emoji habits, reply habits, and avoidances. Separate observations from uncertain inferences. Do not include copied sample phrases or biographical claims inferred from posts.

## Security and privacy

- Keep source samples, compact profile, and custom guidance in local extension storage for the prototype.
- Explain what was collected and provide one action to clear all voice data.
- Never send samples to analytics or unrelated services.
- A client-side Gemini key is extractable from the bundle; don't distribute that build publicly.

## Acceptance checks

- On Posts tab, Adopt replies is refused with a clear instruction; no data is saved.
- On Replies tab, Adopt posts is refused; no data is saved.
- Posts never exceed 40 and replies never exceed 50.
- In a mixed profile feed, only owner-authored items matching the selected category are saved.
- Scrolling is bounded and cancellable, progress is visible, and original scroll is restored on completion/cancel/error.
- Saved counts remain separate in UI, storage, analysis request, and clear action.
- Draft generation uses the profile but not the raw source samples.
