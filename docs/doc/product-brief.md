# OneReply product brief

## Product idea

OneReply helps a person write a more considered reply to a specific X post in their own voice. It should feel like a focused writing partner for the X conversation in front of the user, not a general-purpose answer generator or engagement bot.

## Problem

Generic AI reply tools often produce interchangeable praise, summaries, and engagement bait. They can erase the user's intent and sound unlike the account that posts them. OneReply should help the user say what they mean more clearly while preserving authorship and judgment.

## Target user

An individual who actively reads and participates in X conversations and wants help turning a thought, reaction, question, or disagreement into a concise, context-aware reply.

## Product principles

1. **User remains the author.** The user reviews, edits, and manually posts. Never auto-post.
2. **Specific to the open conversation.** Use the post being viewed and its relevant context; don't output a generic reaction.
3. **Voice is learned once, reused cheaply.** User-approved writing samples produce a compact style profile. Drafting uses the profile, not the full archive on every request.
4. **User intent is helpful, not mandatory.** A freeform thought is optional. The product should still draft a useful, modest reply from context and selected approach when no thought is supplied.
5. **No fabricated identity or facts.** Don't invent personal experience, opinions, or evidence. Don't reuse sample wording as content.
6. **Transparent context controls.** The user can see, edit, rebuild, and clear collected samples, profile, and custom guidance.
7. **X only for the first version.** Optimize for short conversational replies and X's interface.

## Core experience

1. User opens an X post. OneReply detects its text and link in the Chrome Side Panel.
2. User optionally adds their point, then chooses an approach such as natural voice, useful perspective, genuine question, constructive disagreement, or concise directness.
3. OneReply creates a draft using that post, selected approach, compact voice profile, and custom guidance.
4. User edits and copies the draft, then decides whether and how to post it.

## One-time voice setup

The user separately adopts up to 20 of their own posts and up to 30 of their replies from the corresponding profile tabs. OneReply analyzes the two sets once, keeps them distinct, and creates a compact voice profile. Replies are the stronger evidence for reply-writing style; original posts add broader vocabulary and tone evidence. The user can inspect/edit the profile and refresh or clear the source samples.

## Not in the initial scope

- Login, accounts, or hosted backend.
- Automatic posting, scheduled replies, or bulk engagement.
- Multi-platform support.
- A free-running agent or function-calling framework without a concrete user-facing need.
- Full vision support until post media can be passed to Gemini as actual image bytes and tested.

## Success criteria for the prototype

- Correctly identifies the post currently open on X, including during client-side navigation.
- Optional thought works both populated and blank.
- Reply generation is specific, natural, editable, and not generic praise.
- Posts and replies can be adopted separately within explicit caps, and progress is visible.
- The generated profile is reused for drafts without resending raw samples.
- Errors explain what the user can do next.
- Nothing is posted without user action.
