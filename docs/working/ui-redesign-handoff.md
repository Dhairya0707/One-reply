# OneReply UI redesign brief for the implementing agent

Redesign the public website and signed-in customer dashboard. Give the Chrome side panel a light visual polish only. Preserve the current API, account data, extension behavior and work already in the tree. Start with the attached visual study in `onereply-direction.html`. It illustrates composition and hierarchy. Its sample controls, example content and measurements are design guidance.

For this pass, use this direction in place of the visual instructions in `website-redesign-blueprint.md`. Retire the WebGL aurora, mesh, concentric frames, highlight strips, decorative badges and requirement to enlarge the extension design into a whole website. Retain product constraints, pricing sources and accessibility. Read `autoreply-plan.md` and `apps/web/AGENTS.md` first.

## One visual idea

Make the connection between a post and a reply the signature. A thin blue thread runs from the original author's avatar to the draft. A short phrase from the user's take reappears naturally in the reply. This explains what OneReply does even if someone skips the headline.

Use the central designs inside the two Pinterest screenshots as references. From the second, take the white space, dark serif title, small navigation and landscape kept low in the frame. From the first, take a little of the airy blue and playful movement. Let pale sky and soft cloud edges sit behind the lower part of the homepage example. Keep the title area clear. Leave the scenery off the dashboard and extension. Avoid planes, random floating logos, mountains, awards and imitation verification badges. Keep OneReply's mark. Evoke X through the familiar author, handle, post and reply relationship. Make ownership clear.

## Public site

Begin with `apps/web/src/app/page.tsx`, `HeroSection.tsx` and `ReplyStudioDemo.tsx`. Design the first viewport as one composition. At 1440 × 900 a visitor should be able to read both the post and the draft. At 390px the post should start within the first screen.

1. Header — logo left, Examples and Pricing, then Sign in or Dashboard. Keep secondary destinations in the footer. Preserve existing store and auth targets.
2. Hero — **Reply on X in your own words.** Set “your own words” in a restrained serif italic. Supporting line — “Give OneReply a rough thought. It drafts a reply beside the post, and you decide what to send.” Primary action — **Add to Chrome**. On unsupported devices explain desktop Chrome and offer the example.
3. Place a small, working sample thread directly below the action. Show the post, an optional take, then a draft. One sample action changes the wording. Keep the demo local and label it “Example”. No fake loading timers or credits, no account writes. Keep more scenarios behind “Try another post”. Do not recreate an entire browser, timeline, extension and settings panel inside the hero.
4. Below the example, explain Voice Studio in one short section. Show two different phrasings of the same thought. “Give OneReply a few replies you’ve written. Review the voice profile and change anything that feels off.” Link to setup. Mention that a profile is optional.
5. Follow with existing plan information, brief FAQs and footer. Consolidate Why, How it works and Capabilities into the example and voice section. Keep working inbound anchors and update navigation, structured data and mobile links together. Carry typography and spacing into remaining public pages without rewriting policies or inventing claims.

### Example content

- Post by Mira, @mira — “We cut signup from six screens to two. What would you remove first?”
- Your take — “ask for the team name later”
- Draft — “I’d ask for the team name when someone invites a teammate. It can wait until then.”
- Shorter — “I’d save the team name for the first invite.”

The user's idea must survive the rewrite. Let the example explain context and control. Avoid “high signal”, “unlock”, “seamless”, “engagement engine”, provider names, invented growth metrics or generic AI superlatives.

## Dashboard

Recompose `apps/web/src/app/dashboard/page.tsx` around what someone needs to do next. Use a quiet, flat account workspace. Desktop gets a narrow navigation column and one 640–720px content column. Mobile gets a compact section selector above the content. Keep existing deep links including `?tab=dials`.

- **Overview** — lead with the next useful action. Missing extension → “Add OneReply to Chrome”. Installed but disconnected → “Connect extension”. Connected → “Open X”. Preserve the existing connection handshake. Only show “Connected” after confirmation. Show usage once as “{remaining} of {limit} drafts left today” with actual reset time. Use simple linked rows for voice and reply mode. Remove duplicate snapshots and large quota widgets.
- **Reply settings** — Auto / Customize first. “Auto matches the tone and length to the post. Your take comes first.” Customize reveals tone, style, length, approach and existing advanced controls. Keep voice, emoji and thread context choices available in both modes. Label the separate startup preference “Draft when I open a post”. Explain exactly when it spends a draft. Save only when changed, show “Settings saved” or “Saved to your account. Reconnect the extension to sync.” Preserve unsaved changes on errors.
- **Voice Studio** — show one next step for an empty profile, “Build your voice profile in the extension”. For returning users put the editable profile and writing notes first. Keep real access to editing and saving. Never imply training occurs from every reply.
- **Plan and account** — keep billing, usage, data export and deletion accessible. Separate destructive actions. Retain beta and disabled billing behavior.

## Side panel

Retain structure, width, shortcuts, insertion, copy, editing, regenerate, voice workflow and X integration. Remove noisy background effects. Use a white or near-black canvas, one quiet divider, a readable draft and one visually strongest action per state. Keep “Add your take (optional)” close to the draft. Keep the existing settings sheet and mode switch. No decorative clouds or display type here. Preserve light and dark themes. Keep access to old saved preferences for review and deletion.

## Small design system

| Element | Starting specification |
| --- | --- |
| Color | Paper #FFFFFF, ink #101820, secondary #52616D, rule #DFE6EB, action #101820, link and focus #1559B7, sky #EAF5FF. Use stronger boundaries for inputs. Preserve existing dark theme with equivalent semantic roles. |
| Type | One editorial serif for the public headline only, initially Georgia. Use the existing sans for UI. Hero 44–80px, dashboard title 28–32px, section 20–24px, body 16–18px, compact UI 14–15px, metadata 13px. |
| Space | 4, 8, 12, 16, 24, 32, 48, 72, 96px. Outer gutters 20px mobile and 40px desktop. Max page 1120px. Max example 600px. |
| Surfaces | Flat sections separated by space or hairlines. One soft shadow on the floating example. Fields and buttons 10px radius. Reserve full pills for a primary CTA or mode selector. |
| Components | Reuse existing accessible primitives. Define semantic tokens once per runtime. Share names for Button, ModeSelector, SettingRow, TextField, StatusMessage, UsageLine and ThreadExample. Prefer one row with a label and trailing value over nested panels. |
| Interaction | Visible focus, logical tab order, labeled icons, 44px touch targets where feasible, 4.5:1 normal text contrast. Keep transitions to 120–180ms. Honor reduced motion. No animated background or automatic demo playback. |

## Implementation and acceptance

Work in small reviewable passes. Capture current screens, then show the homepage hero and connected dashboard side by side before propagating changes. Preserve existing staged changes. Keep credentials and real customer content out of examples.

- Preserve `mode: auto | manual`, existing manual presets, standalone `autoStart`, explicit web opt-in and synced voice settings. Saving preferences must never generate or post a reply. Keep Reply Memory paused and video analysis off. Users always choose whether to post.
- Test desktop 1440 and 1280, tablet 768, phone 390 and 320, panel 320 and 400. Check long names, long posts, empty voice, offline, unsaved, syncing, failed sync, exhausted usage, both themes, keyboard and zoom. Ensure copy stays readable without clipping.
- Run web typecheck and build, extension tests and build, and API tests for any contract changes. Verify both directions of account sync and inline drafting with a test account. Report anything unverified.
- Deliver before/after screenshots, changed paths, tests and remaining questions. Keep deployment separate.
