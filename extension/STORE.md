# Chrome Web Store setup

This file contains the proposed first listing and the dashboard checklist for OneReply 0.1.0. Upload the versioned ZIP from `extension/release/`; upload the listing images separately. Do not publish until the privacy and reviewer setup below is complete.

## Listing fields

**Name**

OneReply

**Short description**

Draft and refine replies on X, then review and insert them yourself.

**Category**

Productivity

**Language**

English

**Detailed description**

> Write replies that start with your point.
>
> OneReply is an AI writing assistant for X. Open a post, add the thought you want to express (or leave it blank), and get a reply draft in a side panel beside the conversation.
>
> - Draft from the open post and available conversation context.
> - Ask for a different angle, tone, or length.
> - Optionally personalize drafts with writing preferences or samples you provide.
> - Refine text from the X reply composer.
> - Review and edit every draft before inserting it. OneReply never posts for you.
>
> A OneReply account is required. When you request a draft, relevant post context and your input are sent to OneReply’s servers and AI providers. Optional writing samples are processed when you choose Voice Studio. See the privacy notice for details about data handling and diagnostic traces: https://onereply.cc.cd/privacy

**Homepage URL**

https://onereply.cc.cd

**Support URL**

https://onereply.cc.cd/contact

**Privacy policy URL**

https://onereply.cc.cd/privacy

## Privacy practices tab

**Single purpose**

OneReply drafts and refines replies to X posts using relevant post context and optional writing preferences; users review and insert drafts manually.

**Permission justifications**

- `sidePanel`: Keeps the post visible while a user reviews and edits a reply draft.
- `storage`: Stores the OneReply session, user settings, cached usage, and optional writing samples in Chrome local storage.
- `scripting`: Reconnects OneReply’s bundled scripts to supported pages that were already open when the extension was installed or updated.
- X/Twitter host access: Reads the open post and available conversation context, supports the optional user-initiated Voice Studio scan of the user’s own posts, and inserts a draft into the reply composer only when the user chooses to do so.
- `https://onereply.cc.cd/*`: Connects the extension to the signed-in OneReply dashboard for account and preference sync.
- `https://api.onereply.cc.cd/*`: Sends authenticated drafting, refinement, feedback, and personalization requests to OneReply’s API.

**Data types to disclose in the dashboard**

- Personally identifiable information: OneReply account identifier and email used for account and extension sync.
- Authentication information: the OneReply session token stored by the extension and sent to OneReply for authenticated API requests.
- Website content: X post and conversation context, media references, and optional writing samples read for a user-requested draft or Voice Studio scan.
- User activity: extension preferences, usage counts, and user interactions such as requesting or refining a draft and rating a reply.
- Personal communications: user notes, reply drafts, writing samples, and feedback comments.

Do not select financial or payment information: payment details are not collected by the extension. Review each dashboard definition before checking the boxes. Certify the Limited Use statements only after confirming the current privacy notice and shipped behavior match these disclosures. The live privacy notice includes the data sent to AI providers and Langfuse, including prompts, context, draft output, feedback, and identifiers.

## Store listing images

Use files from `marketing/exports/chrome-store/`:

- Store icon: `icon-128.png` (128 × 128).
- Screenshots: `screenshot-1-hero.png` through `screenshot-5-experience.png` (each 1280 × 800; upload up to five).
- Small promotional tile: choose one `promo-small-*.png` (440 × 280).
- Marquee tile: optional; choose one `marquee-*.png` (1400 × 560).
- Promotional video: optional; add only a public product walkthrough that matches the submitted build.

The images use a designed demo post and demo account. Confirm the shown controls, labels, and current side-panel design still match 0.1.0 before submitting them. Avoid promising automatic posting; the extension leaves sending to the user.

## Distribution and reviewer setup

- Price: Free. Paid billing is currently disabled during beta.
- Visibility: use **Unlisted** for an initial, link-only release; switch to **Public** when ready for general discovery. Unlisted and private listings still receive policy review.
- Regions: select the intended launch regions; choose all regions only if support and service are ready there.
- Test instructions: reviewers need a working account because the extension requires sign-in. Create a dedicated reviewer account with no personal data and put its credentials only in the dashboard’s private test-instructions field. Never put credentials in this repository, ZIP, listing, or chat.
- Test path: sign in on https://onereply.cc.cd, choose **Sync extension**, open a public X post, generate and refine a draft, insert it into the reply box, and confirm it remains editable and is not posted automatically.
- Developer account: confirm the publisher email, account registration, and required 2-step verification in the dashboard before submission.

## Pre-upload checklist

1. Build a fresh store ZIP: `cd extension && npm run package`.
2. Upload `extension/release/OneReply-0.1.0.zip` under the matching manifest version.
3. Check the ZIP contains only the extension runtime files; it must not contain `.env`, provider keys, tests, source maps, or development files.
4. Paste the listing fields above and upload the image assets separately.
5. Enter the privacy URL and complete single-purpose, permission, data-use, and Limited Use disclosures so they match the shipped build and privacy notice.
6. Complete distribution and reviewer instructions. Keep reviewer credentials private in the dashboard.
7. Submit for review. If you want to control the launch timing, turn off automatic publishing when submitting; publish manually after approval.

Chrome’s current guidance requires a current privacy policy and consistent dashboard disclosures for extensions that handle user data. See [complete listing information](https://developer.chrome.com/docs/webstore/cws-dashboard-listing), [privacy practices](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy), [program policies](https://developer.chrome.com/docs/webstore/program-policies/policies), and [distribution settings](https://developer.chrome.com/docs/webstore/cws-dashboard-distribution).
