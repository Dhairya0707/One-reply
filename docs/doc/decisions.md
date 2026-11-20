# Decisions and open questions

## Decisions captured so far

- Build the first version as a Chrome Side Panel extension, not a login-based product.
- Focus only on X replies.
- No automated posting; draft, edit, copy, and let the user decide.
- A user thought is optional.
- Voice adoption is a one-time profile-building step, with explicit source samples and reusable compact analysis.
- Limits: 40 original posts and 50 replies (replies lead as primary signal, posts supplement).
- Keep posts and replies distinct with smart low-signal filtering (<3 words skipped unless asking a question; parent media awareness stored).
- Use Gemini through `@google/genai`; primary model string in code is `gemini-3.5-flash-lite` (with fallback).
- Voice profile synthesis generates a concise (~180-220 words) non-binding Markdown style guide focusing on underlying instincts rather than rigid templates or hardcoded phrases.

## Open product/engineering questions for discussion

1. When the user leaves their thought blank, should the default be one best reply or a small set of distinct reply angles?
2. Should approach choices be a permanent menu, or should they become contextual quick actions after the first loop is reliable?
3. Should replies or posts have more weight in the voice profile? Current recommendation: replies lead for reply behavior; posts supplement.
4. Should the extension require the visible Posts/Replies tab to be selected, or use a more robust supported data source if one becomes available?
5. What should happen when the current post contains media? Full vision requires fetching/encoding image bytes and sending supported Gemini image parts; URL text is insufficient.
6. Should profile scanning require a deliberate start and include a cancel control? Recommendation: yes.
7. Which formats should be excluded from voice samples (quotes, reposts, very short posts, non-English content)?
8. How should the prototype key strategy evolve before anyone besides the developer uses the extension?

## Next recommended milestone

Before adding features, make profile adoption trustworthy: reliable category detection, strict separate caps, bounded/cancellable scan with progress and scroll restoration, and clear sample counts. Then verify end-to-end in Chrome on representative X profile layouts. After that, test voice-profile quality on a small set of real posts and replies.
