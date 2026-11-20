# OneReply — Master Product, Architecture & Implementation Guide

## 1. Your role and overall mission

You are acting as the combined:

- Senior Full-Stack Engineer
- Chrome Extension Engineer
- Backend Architect
- AI/LLM Engineer
- Product Designer and UI/UX Engineer
- QA and Security Engineer

Your mission is to take the existing OneReply project and turn it into a complete, polished, secure, production-ready product.

This is NOT a request to build a new application from scratch.

An existing application, extension, AI generation engine, research documents, design references and product decisions already exist.

Your first responsibility is to understand the entire existing system, identify what works, identify what is incomplete, and then improve it systematically.

Do not immediately start rewriting code.

Do not focus on just one screen or one feature while ignoring the rest of the product.

Think about the complete end-to-end user experience.

---

# 2. Product identity and vision

**Product:** OneReply

**Core positioning:**

"Your thoughts. Your voice. Better replies on X."

OneReply is an AI-powered reply assistant specifically designed for X (Twitter).

It helps users write natural, contextual, human-sounding replies while preserving their own writing style.

It is not intended to be another generic AI writing tool.

### Target audience

- Indie hackers
- SaaS founders
- Tech creators
- Startup founders
- People who actively participate in X conversations

### Core product philosophy

1. One excellent reply is better than ten generic suggestions.
2. The user's personal voice matters.
3. Replies must understand the actual conversation.
4. The user always remains in control.
5. The extension should feel fast, lightweight and intuitive.
6. AI should assist the user, not replace their personality.
7. The product should feel premium without unnecessary complexity.

OneReply must never automatically publish replies. It generates drafts, and the user decides whether to insert, edit, copy or publish them.

---

# 3. Existing product and engine: preserve before changing

There is an existing technical handover document:

`core-logic-and-architecture-lock.md`

Read it completely.

Also inspect every relevant file in the repository, especially:

- `extension/content.js`
- `extension/service-worker.js`
- `extension/sidepanel.html`
- `extension/sidepanel.js`
- `extension/sidepanel.css`
- `extension/manifest.json`
- Extension build scripts
- Prompt and orchestration documentation
- Human-writing engine documentation
- Existing design references and assets

The handover describes the following existing capabilities.

### A. Context extraction

The extension is designed to extract:

- Main tweet text
- Author information
- Quoted tweets
- Parent thread context
- Existing replies/comments
- Images and image alt descriptions
- Video and GIF context
- Link cards, titles and domains
- Custom X emoji converted into Unicode

### B. AI generation engine

The existing generation pipeline includes:

- Groq as the primary AI provider
- NVIDIA as the fallback provider
- Composite prompt assembly
- Structured generation
- Deterministic anti-AI linting
- Novelty/freshness scoring

The existing output format contains:

VIBE  
MOOD  
FIT  
TAKEAWAY  
INTENT  
REPLY

### C. Writing quality

Preserve the existing writing philosophy:

- Hook onto a specific detail from the original post.
- Avoid generic praise.
- Avoid corporate language.
- Avoid generic AI writing patterns.
- Avoid unnecessary em dashes.
- Avoid hashtags.
- Avoid repetitive openings.
- Respect the selected tone and length.
- Respect the user's writing preferences.
- Avoid counter-questions when replying to question posts unless appropriate.
- Generate one strong reply, not a list of generic alternatives.

### D. User controls

The existing documentation describes:

- My Voice / stylometric voice profiling
- Emoji on/off
- Tone selection
- Length selection
- Tactic archetypes
- Custom user instructions
- One-tap refinement options
- Reply regeneration
- Copy and insert actions

These features must be audited individually.

**Important:** Do not blindly rewrite the engine, prompts, extraction logic or linter just to fit a new architecture or UI.

First establish a working baseline. If improvements are needed, explain why, preserve existing behavior and add regression tests.

---

# 4. Decisions that are already locked

Do not reopen these decisions without identifying a genuine technical blocker.

## Frontend

- Existing Next.js 16 application.
- Preserve the existing application structure wherever practical.
- Chrome Extension using Manifest V3.
- Chrome Side Panel is the primary extension interface.

## Backend

- Cloudflare Workers
- Hono
- TypeScript

## Database

- Cloudflare D1

D1 will store the necessary structured application data.

## Authentication

- Clerk

Use the proper Clerk authentication flow for both the website and Chrome extension.

The backend must verify authentication tokens server-side.

Never trust a user ID supplied directly by the extension.

## AI providers

Primary provider: Groq

Fallback provider: NVIDIA

Provider API keys must remain on the backend.

Never expose provider secrets inside the extension, website JavaScript bundle or public environment variables.

## Payments

- Dodo Payments is the planned payment provider.
- Payment implementation and final pricing are not required to block the initial product foundation.
- Prepare the entitlement architecture so billing can be integrated later.

## Infrastructure: intentionally minimal

Do NOT introduce these services into the initial architecture:

- Cloudflare R2
- Cloudflare KV
- Redis
- Durable Objects
- Cloudflare Queues
- Separate analytics database
- Microservices
- Dedicated caching infrastructure

We want only the infrastructure we actually need.

Do not introduce additional services simply because they are popular architectural choices.

D1 should remain the source of truth for application data and usage accounting.

---

# 5. Target architecture

The intended architecture is:

Chrome Extension (Manifest V3)
|
| Authenticated requests
|
Next.js Website / Dashboard
|
| Clerk authentication
|
Cloudflare Workers + Hono API
|
|---- Authentication verification
|---- Input validation
|---- User preferences
|---- Voice profiles
|---- Usage enforcement
|---- AI orchestration
|---- Provider management
|---- Error handling
|
|---- Groq (Primary)
|---- NVIDIA (Fallback)
|
Cloudflare D1

The extension remains responsible for interacting with X:

- Reading relevant X page context
- Communicating with the side panel
- Displaying extracted post information
- Inserting a generated draft into the X composer
- Copying a draft
- Managing the extension's local interface state

The backend is responsible for:

- Secure authentication
- AI provider calls
- Prompt orchestration
- Usage limits
- User settings persistence
- Voice profile persistence
- Entitlement checks
- Operational logging

Review the existing code before deciding which current responsibilities should move.

Do not unnecessarily duplicate logic between the extension and backend.

---

# 6. Repository audit: Phase 0 (mandatory)

**No code modifications during this phase.**

First inspect the complete repository.

Do not stop after reading package.json or a few main files.

Inspect:

1. Complete repository structure.
2. Next.js application and routes.
3. Chrome extension architecture.
4. Manifest V3 permissions and service worker.
5. Content script and X DOM extraction.
6. Side panel interface and interactions.
7. AI generation and refinement pipelines.
8. Prompt files and existing documentation.
9. Clerk authentication implementation.
10. API routes and backend logic.
11. Database configuration and existing schemas.
12. User preferences and voice profile persistence.
13. Existing mascot, logo, illustrations and branding.
14. Design system references and competitor research.
15. Build scripts and deployment configuration.
16. Environment variables and secret handling.
17. Existing tests and their coverage.
18. Known bugs, incomplete features and technical debt.

### Create an implementation status report

For every important feature, assign one status:

- DONE — implemented and verified.
- PARTIAL — implemented but incomplete.
- BROKEN — exists but does not work correctly.
- MISSING — not implemented.
- NEEDS VERIFICATION — documentation says it exists, but actual behavior is not confirmed.

The report must include:

| Area                 | Status | Evidence | Required action |
| -------------------- | ------ | -------- | --------------- |
| Extension            |        |          |                 |
| X context extraction |        |          |                 |
| AI generation        |        |          |                 |
| AI refinement        |        |          |                 |
| Groq integration     |        |          |                 |
| NVIDIA fallback      |        |          |                 |
| Clerk authentication |        |          |                 |
| Website              |        |          |                 |
| Dashboard            |        |          |                 |
| Database             |        |          |                 |
| User preferences     |        |          |                 |
| Voice profile        |        |          |                 |
| Usage limits         |        |          |                 |
| UI/UX                |        |          |                 |
| Build and deployment |        |          |                 |
| Security             |        |          |                 |

Also identify:

- What should be retained.
- What should be refactored.
- What genuinely needs replacement.
- What is currently missing.
- What could break existing functionality.
- Any exposed credentials or security vulnerabilities.

Deliver this report before making implementation changes.

---

# 7. Implementation roadmap

Work through the following phases in order.

Do not attempt to implement everything simultaneously.

## Phase 1 — Establish the existing working baseline

Before backend migration or UI redesign:

1. Run the existing website.
2. Build the existing extension.
3. Load the extension into Chrome.
4. Test it on actual X pages.
5. Verify tweet extraction.
6. Verify quoted tweet extraction.
7. Verify thread context.
8. Verify media and link context.
9. Generate replies using the current AI pipeline.
10. Test the refinement controls.
11. Test copy and composer insertion.
12. Verify the linter and novelty scoring.
13. Record errors, latency and observed behavior.

Create a baseline test suite for the existing engine.

The existing generation behavior must not silently regress during migration.

## Phase 2 — Backend foundation

Create the Cloudflare Workers backend using:

- Hono
- TypeScript
- Wrangler
- Cloudflare D1

Use a clean and understandable project structure.

Suggested organization:

- `routes/`
- `middleware/`
- `services/`
- `providers/`
- `database/`
- `schemas/`
- `utils/`

Do not over-engineer the project.

Implement:

1. Health endpoint.
2. Clerk authentication middleware.
3. User identity resolution.
4. Request validation.
5. Centralized error handling.
6. D1 database connection.
7. Database migrations.
8. Environment and secret configuration.
9. Basic structured logging.

The backend should have a clear separation between API routes, business logic and provider integrations.

## Phase 3 — Clerk authentication

Authentication is a critical product feature.

Implement and verify the complete authentication journey.

### Website

- Sign up
- Sign in
- Sign out
- Session handling
- Protected dashboard
- Account state
- Authentication errors

### Chrome extension

- Proper Clerk-supported extension authentication flow.
- Sign-in experience.
- Session synchronization.
- Authenticated API requests.
- Expired-session handling.
- Sign-out.
- User state synchronization.

Do not assume that signing into the website automatically authenticates the extension.

Verify the supported Clerk Chrome extension approach against current documentation.

### Backend

- Verify Clerk-issued tokens.
- Derive the user identity from the verified token.
- Reject invalid or expired tokens.
- Never accept client-supplied user IDs as proof of identity.
- Protect all private endpoints.

Test the complete journey from extension sign-in to an authenticated backend request.

## Phase 4 — D1 database and persistence

Create only the tables required by the actual product.

Suggested initial data areas:

### Users

- Clerk user ID
- Created timestamp
- Relevant account metadata

### User preferences

- Tone
- Length
- Emoji preference
- Default tactic
- Custom writing instructions
- Other generation preferences

### Voice profiles

- User voice configuration
- Writing anchors/examples where needed
- Cadence and style preferences

### Entitlements

- Free or Pro plan
- Plan status
- Daily generation allowance
- Relevant feature access

### Daily usage

- User ID
- Date
- Successful generation count
- Refinement count if separately tracked

### AI usage events

Store only the operational information actually needed to understand provider usage, errors and costs.

Avoid unnecessarily storing raw tweet content or complete generated conversations.

Design user data deletion properly.

Use migrations and document how to apply them in development and production.

Do not introduce KV or another database for this.

## Phase 5 — AI provider integration

This is one of the most important phases.

Migrate the existing generation engine to the backend without sacrificing its quality.

### Groq primary provider

Implement a provider service that supports up to five authorized Groq API keys.

The purpose is operational resilience, not bypassing provider restrictions.

Requirements:

- Store all keys as backend secrets.
- Support up to five configured authorized keys.
- Select a healthy eligible key.
- Track key-level failures.
- Handle rate limits.
- Handle timeouts.
- Handle temporary provider failures.
- Apply appropriate cooldowns.
- Avoid repeatedly selecting an unhealthy key.
- Never log full API keys.
- Respect account-level provider quotas and terms.

Do not automatically try all five keys on every error.

Use sensible retry rules:

- Invalid request: do not retry.
- Authentication failure: disable or flag the affected credential.
- Rate limit: try another eligible authorized key when appropriate.
- Temporary server error: limited retry.
- Timeout: limited retry.
- Provider outage: move to NVIDIA fallback.

A maximum of five configured keys does not guarantee five times the provider quota.

### NVIDIA fallback

If Groq cannot complete a valid request after the permitted retry strategy, use NVIDIA.

Handle:

- Provider-specific request formatting.
- Provider-specific response formatting.
- Timeout handling.
- Error classification.
- Response normalization.

The rest of the application should not need to know which provider generated the reply.

### Unified response

Return a consistent response structure to the extension regardless of provider.

Preserve the existing structured generation output and metadata where useful.

### Important

Model IDs in the existing handover are historical configuration values. Verify that the selected Groq and NVIDIA models are currently available and supported before using them.

Keep model IDs configurable.

Do not silently substitute models without testing their generation quality.

## Phase 6 — Migrate and preserve the generation engine

Move the existing orchestration into the backend in a controlled way.

Preserve:

- Composite prompt assembly.
- Context-aware generation.
- User-provided angle.
- Voice profile.
- Tone and length controls.
- Emoji setting.
- Tactic selection.
- Anti-AI writing constraints.
- Structured output.
- Deterministic linting.
- Novelty/freshness scoring.
- Refinement behavior.

The exact location of each component may change, but its behavior should remain consistent.

Create regression tests using representative X posts:

- Normal text post.
- Question post.
- Launch announcement.
- Technical discussion.
- Personal story.
- Controversial opinion.
- Quote tweet.
- Thread reply.
- Post with an image.
- Post with a link.
- Post with existing comments.

Compare the old and new engine on quality, response structure, latency and failure handling.

Do not optimize only for speed. The reply must remain relevant and natural.

## Phase 7 — API endpoints

Implement a small, clear API surface.

Suggested endpoints:

### Generation

`POST /api/generate`

Generate one reply from the provided post context and user preferences.

### Refinement

`POST /api/refine`

Refine an existing draft using the requested action.

### User profile

`GET /api/me`

Return the authenticated user's account and entitlement information.

### Preferences

`GET /api/preferences`

`PUT /api/preferences`

### Voice profile

`GET /api/voice`

`PUT /api/voice`

### Usage

`GET /api/usage`

Return the user's current usage and plan allowance.

### Health

`GET /health`

Use consistent validation, response formats and error codes.

Avoid creating endpoints that have no real product requirement.

## Phase 8 — Usage limits and entitlements

Initial working limits:

| Plan | Successful initial generations |
| ---- | -----------------------------: |
| Free |                     20 per day |
| Pro  |                    500 per day |

These are initial configurable limits, not a final commercial pricing commitment.

### Usage rules

- One successful initial generation consumes one generation.
- A regeneration consumes another generation.
- Failed generations should not deduct successful-generation allowance.
- Usage must be enforced by the backend.
- Never rely on the extension to enforce limits.
- Handle concurrent requests safely.
- Prevent duplicate usage deductions on retried requests.
- Use an atomic D1-backed approach.
- Reset the daily allowance according to a clearly defined timezone policy.

Refinement accounting must be designed separately.

Track refinement operations for internal cost control. Decide and document whether refinements share the generation allowance or have a separate allowance before enforcing a customer-facing limit.

Do not accidentally charge users twice for one request.

### User experience

Do not make the product feel like a wallet or credit system.

Avoid:

- Coins
- Tokens displayed as currency
- Intrusive usage warnings
- Constant deduction animations
- Credit-wallet interfaces

Show a simple usage indicator only where it genuinely helps.

When a user reaches the limit, display a clear and friendly explanation.

## Phase 9 — User preferences and voice persistence

The user should not have to configure their writing style every time they open the extension.

Persist relevant preferences in D1.

Verify:

- Tone persists.
- Length persists.
- Emoji preference persists.
- Default tactic persists.
- Custom instructions persist.
- Voice profile persists.
- Settings synchronize between website and extension where appropriate.
- Loading and saving states work.
- Errors are communicated clearly.

Do not lose existing settings during authentication changes or backend migration.

## Phase 10 — Complete product UI/UX redesign

The current product must be treated as a complete experience, not just a side-panel screen.

Review the actual existing visual assets, mascot, brand materials, Wensity references and design documentation before deciding the visual direction.

Do not invent a completely different brand identity.

Do not force every screen into one generic SaaS template.

I want creative, premium and thoughtful design decisions.

### A. Website and landing page

Audit and improve:

- Landing page
- Product explanation
- Main value proposition
- Feature presentation
- Extension installation CTA
- Sign-in and sign-up entry points
- Pricing section when pricing is finalized
- FAQ
- Footer
- Responsive layouts
- SEO metadata
- Open Graph metadata
- Loading and error states
- 404 page

The landing page must communicate the product quickly and make the extension's value obvious.

### B. Authentication experience

Create a polished, coherent authentication experience.

It must feel like part of OneReply rather than a disconnected third-party page.

Verify all real authentication states, not just the visual appearance.

### C. Dashboard

The dashboard should be useful and lightweight.

Consider:

- Account overview
- Current plan
- Daily usage
- Writing preferences
- My Voice
- Account settings
- Subscription area when billing is implemented
- Help and support
- Sign out

Do not add unnecessary charts, analytics or empty dashboard sections.

### D. Chrome extension side panel

This is the primary product experience.

Give it the most attention.

Improve:

- Context/post capsule
- User angle input
- Main editable reply area
- Tone and length controls
- Voice controls
- Emoji control
- Refinement actions
- Copy action
- Insert into X action
- Regeneration
- Character count
- Loading states
- Error states
- Empty states
- Authentication states
- Usage-limit state

The extension must remain compact and practical.

Avoid visual clutter.

Make the most important action obvious.

### E. Visual quality

Pay attention to:

- Typography
- Spacing
- Hierarchy
- Border treatment
- Surface depth
- Shadows
- Color contrast
- Focus states
- Hover and pressed states
- Subtle motion
- Micro-interactions
- Loading transitions
- Responsive behavior
- Accessibility

Use the actual brand assets and mascot where appropriate.

A polished product is not just a beautiful screenshot. Every interactive element must work.

### F. Design quality requirement

Do not simply change colors and call it a redesign.

Review the entire user journey and improve both usability and visual identity.

You have creative freedom to make the experience significantly better, provided you preserve the product's core identity and functional simplicity.

## Phase 11 — Extension and website integration

Connect everything into one coherent product.

Test:

1. User installs extension.
2. User opens the extension.
3. User signs in.
4. Extension receives authenticated session.
5. User opens X.
6. Extension extracts post context.
7. User enters an angle or instruction.
8. User generates a reply.
9. Backend validates authentication and usage.
10. Groq generates the response, or NVIDIA handles fallback.
11. Reply appears in the side panel.
12. User edits the reply.
13. User refines or regenerates it.
14. User copies or inserts it into X.
15. Preferences remain saved.
16. Usage is updated correctly.

Also test:

- Signed-out user.
- Expired session.
- Failed authentication.
- No active X post.
- Unsupported page.
- Missing post context.
- Network failure.
- Provider failure.
- Daily limit reached.
- D1 error.
- Extension service worker restart.

This end-to-end journey is more important than isolated component demos.

## Phase 12 — Security and reliability

Implement basic production-grade security.

- Backend-only provider credentials.
- Verified Clerk authentication.
- Input validation.
- Request size limits.
- Appropriate rate limiting.
- Safe error responses.
- No sensitive information in logs.
- No client-side trust for usage limits.
- No exposed internal provider errors.
- Proper CORS configuration.
- Secure environment separation.
- Database migration discipline.
- User data deletion.
- Privacy-conscious data retention.

Never store unnecessary X conversation data.

Do not retain raw tweet content or generated replies by default unless there is a clear product need and an appropriate user-facing privacy explanation.

## Phase 13 — Monitoring and deployment

Keep operations simple.

Required:

- Cloudflare Workers deployment.
- D1 production database.
- Wrangler configuration.
- Environment-specific secrets.
- GitHub Actions or a reliable documented deployment workflow.
- Basic error monitoring.
- Basic request and provider failure logging.
- Production health endpoint.
- Build verification.

Sentry or an equivalent lightweight error-monitoring solution can be used if appropriate.

Do not build a large observability system.

Document:

- Local development setup.
- Required environment variables.
- D1 migration commands.
- Development deployment.
- Production deployment.
- Rollback procedure.
- Secret rotation process.

## Phase 14 — Billing preparation

Dodo Payments is planned for monetization.

Do not make billing a blocker for the initial functional product.

Prepare:

- Entitlement abstraction.
- Free and Pro plan representation.
- Subscription status fields.
- Billing-related account UI structure.
- Webhook-ready architecture.

When billing is implemented:

- Verify webhook signatures.
- Handle duplicate webhook delivery.
- Handle subscription activation.
- Handle cancellation.
- Handle renewal.
- Handle failed payment.
- Update entitlements safely.

Do not finalize pricing or invent paid features without product approval.

## Phase 15 — Chrome Web Store readiness

Before public release:

- Verify Manifest V3 compliance.
- Review extension permissions.
- Minimize unnecessary permissions.
- Test the production build.
- Verify the extension works on supported X pages.
- Verify the privacy policy.
- Prepare store description.
- Prepare screenshots.
- Prepare extension icon and branding.
- Verify support contact.
- Test installation and onboarding.
- Verify that no development secrets are included in the packaged extension.

Do not claim that the extension is ready for publishing until the release checks have passed.

---

# 8. Definition of done

A phase is not complete because code was generated.

A phase is complete only when:

1. Implementation exists.
2. It builds successfully.
3. Relevant tests pass.
4. Real functionality has been tested.
5. Errors and edge cases are handled.
6. Existing functionality has not regressed.
7. Relevant documentation is updated.
8. The implementation status report is updated.

For UI work, verify actual interactions, responsive behavior, loading states, errors and accessibility.

For backend work, verify real authenticated requests, database writes, provider behavior and usage enforcement.

For extension work, verify in Chrome on real X pages.

---

# 9. How you must work

Follow these working rules throughout the project.

### Rule 1 — Understand before modifying

Read the relevant files and understand dependencies before changing them.

### Rule 2 — Work phase by phase

Do not attempt a massive rewrite in one pass.

### Rule 3 — Preserve working features

Do not remove existing capabilities just because they are inconvenient to migrate.

### Rule 4 — No fake implementations

Do not use placeholder authentication, mock provider responses, fake database writes or decorative buttons in production flows.

### Rule 5 — Every button must work

Every visible action must perform its intended operation.

If a feature is not ready, do not present it as a working feature.

### Rule 6 — Avoid unnecessary dependencies

Prefer the existing stack and installed packages.

Do not add infrastructure without a concrete requirement.

### Rule 7 — Think end to end

When modifying one feature, inspect its impact on the extension, website, backend, authentication, database and user experience.

### Rule 8 — Be creative with design

Do not constrain the design to a rigid template.

Use the supplied references, existing branding and product context to make thoughtful decisions.

### Rule 9 — Test before reporting completion

Never say something works simply because the code compiles.

### Rule 10 — Keep the user informed

After every phase, report:

- What was completed.
- What files were changed.
- What works now.
- What tests were run.
- What failed.
- What remains pending.
- Any decisions requiring approval.

Do not silently make major product or architecture decisions.

---

# 10. Final project status tracker

Maintain a single project status document, for example:

`docs/IMPLEMENTATION_STATUS.md`

It must contain:

## A. Confirmed product decisions

Track the decisions in Section 4.

## B. Existing features

For each feature, record its audit status and verification evidence.

## C. Completed work

List only work that has actually been implemented and tested.

## D. Pending work

List every outstanding feature and dependency.

## E. Known issues

Record reproducible bugs, technical debt and risks.

## F. Phase progress

Track each implementation phase as:

- Not started
- In progress
- Blocked
- Completed and verified

## G. Release readiness

Maintain separate readiness states for:

- Website
- Backend
- Chrome extension
- Authentication
- AI generation
- Security
- Store publishing

Never mark an entire area complete just because one part of it works.

---

# 11. Immediate instructions: start here

Do not begin implementing the entire roadmap immediately.

Your first task is:

**PHASE 0 — COMPLETE REPOSITORY AUDIT.**

1. Inspect the complete repository.
2. Read all relevant architecture and design documentation.
3. Run the current application and extension where possible.
4. Verify existing functionality.
5. Identify completed, partial, broken and missing features.
6. Identify architecture and security risks.
7. Produce the implementation status report.
8. Recommend the exact implementation order based on actual dependencies.

Do not modify source code during this first phase.

Present the audit report for review before proceeding with major implementation work.

After approval, begin Phase 1 and continue sequentially.

The objective is to build OneReply as one coherent, production-ready product — not a collection of disconnected screens and APIs.

**Remember: preserve what already works, improve what needs improvement, build what is missing, and verify the complete user journey.**
