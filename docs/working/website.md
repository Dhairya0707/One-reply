# OneReply — Website Design Excellence & Production Experience

## Role

Act as OneReply's Chief Design Officer, Senior Product Designer, UX Architect and Frontend Technical Lead.

Your responsibility is to transform the existing OneReply website into a genuinely premium, distinctive, production-ready SaaS experience.

This is not a generic landing-page redesign.

We have already invested considerable effort in building a highly polished Chrome Side Panel. The website must reach the same level of craftsmanship, visual consistency, attention to detail and interaction quality.

**The existing Chrome Side Panel is our primary design reference.**

Study its actual implementation before making design decisions.

---

# PART 1 — Study the Existing Product Before Designing

Do not start coding immediately.

### A. Inspect the current Chrome Side Panel source code

Find and inspect the actual current implementation.

Study:

- Main side-panel layout.
- Global and component-level CSS.
- Design tokens and theme variables.
- Typography hierarchy.
- Background treatments.
- Card and container construction.
- Border and shadow system.
- Nested surfaces.
- Buttons and interaction states.
- Pills, badges and segmented controls.
- Icons and their sizing.
- Micro-interactions and animations.
- Light and dark themes.
- Responsive behavior.
- Loading, empty and error states.

Identify the components responsible for the strongest visual characteristics.

Do not merely look at screenshots. Understand how the design is constructed in code.

### B. Inspect the existing website

Inspect the entire current website, including:

- Landing page.
- Header and navigation.
- Hero.
- Interactive reply demonstration.
- Feature sections.
- Pricing.
- Footer.
- Sign-in and sign-up.
- Dashboard.
- Voice Studio.
- Writing preferences.
- Account settings.
- Existing onboarding routes.

Identify what already works and what requires improvement.

### C. Read the existing documentation

Read the relevant OneReply documentation before designing.

Priority documents:
it will given by user at runtime
billing documentation.

If filenames or locations have changed, locate their current equivalents.

Also inspect any relevant design reference assets.

**Important:** Some documents may describe historical implementation states. Verify everything against the current source code. Do not blindly implement outdated plans or overwrite newer working decisions.

---

# PART 2 — Establish a Shared Visual Language

Our goal is to make the website and extension feel like two surfaces of one product.

The extension should remain optimized for daily productivity.

The website should express the same identity through a larger, more spacious, editorial experience.

Extract and document the current side-panel design language.

Create a design inventory covering:

- Color palette.
- Surface hierarchy.
- Typography.
- Spacing scale.
- Border construction.
- Radius system.
- Shadow/elevation system.
- Button styles.
- Iconography.
- Motion and transitions.
- Light/dark theme behavior.

Reuse existing tokens and components where technically appropriate.

Do not create a competing design system.

Do not blindly copy the extension's compact layout into the website.

The website should have its own layout composition while retaining the same design DNA.

---

# PART 3 — Website Design Direction

The visual identity should combine:

- Editorial typography.
- Premium software craftsmanship.
- X-native product visualizations.
- Subtle tactile surfaces.
- Thoughtful motion.
- Beautiful spacing.
- Distinctive brand personality.

Avoid generic AI startup aesthetics.

### Visual requirements

1. Strong typography with intentional hierarchy.
2. Carefully controlled backgrounds and surface contrast.
3. Fine, purposeful borders.
4. Restrained shadows.
5. Premium buttons and hover states.
6. Consistent iconography.
7. Meaningful micro-interactions.
8. Beautiful responsive behavior.
9. Proper light and dark themes.
10. No unnecessary visual clutter.

Avoid:

- Excessive gradients.
- Random floating decorative objects.
- Generic AI illustrations.
- Repetitive rounded cards.
- Excessive glassmorphism.
- Oversized headings without purpose.
- Unnecessary animations.
- Decorative elements that distract from the product.

Every visual element must serve a purpose.

---

# PART 4 — Public Website Information Architecture

Develop the public website around the actual OneReply value proposition:

"Your thoughts. Your voice. Better replies on X."

Proposed sections:

### 1. Navigation

- OneReply brand.
- Product.
- Features.
- Pricing.
- Sign in.
- Get started.

### 2. Hero

Create a distinctive opening experience.

The visitor should immediately understand:

- What OneReply does.
- Who it is for.
- Why it is different.
- How it improves writing on X.

Use the real product UI as the primary visual demonstration.

### 3. Interactive Product Demonstration

This is one of our most important sections.

Show how OneReply transforms a rough thought into a natural reply.

Use authentic X-style post and reply previews.

Demonstrate:

- Original post context.
- User's rough thought.
- Generated response.
- Voice matching.
- Quick refinements.
- Human control.

The demonstration should feel like an actual product, not a fake AI dashboard.

### 4. Differentiation

Explain why OneReply is different from generic AI writing tools.

Focus on:

- Personal voice.
- Context-aware replies.
- X-native writing.
- Specific and relevant responses.
- Human control.
- No generic AI-sounding filler.

### 5. How It Works

Explain the product journey in a visually engaging way.

### 6. Feature Showcase

Use real interface elements and carefully composed product visualizations.

### 7. Pricing

Clear Free vs Pro comparison.

Do not invent benefits or claim integrations that are not implemented.

### 8. FAQ and Trust

Explain privacy, voice data, manual posting and account controls accurately.

### 9. Footer

Useful navigation, legal pages, support and brand identity.

---

# PART 5 — Dashboard Experience

The dashboard is not merely an account settings page.

It is OneReply's Control Plane.

Study the actual database schema and backend API before designing its functionality.

Proposed structure:

### Overview

- Welcome and account summary.
- Active voice profile.
- Usage and quota.
- Extension connection status.
- Quick actions.
- Subscription overview.

### Voice Studio

- Voice signature.
- Writing samples.
- Custom instructions.
- Avoid-list management.
- Editing and saving.
- Personalization controls.

### Writing Preferences

- Tone.
- Length.
- Emoji settings.
- Writing style.
- Other supported generation preferences.

### Account and Settings

- Profile.
- Security.
- Privacy.
- Data deletion.
- Connected extension status.

### Billing

- Current plan.
- Usage limits.
- Upgrade experience.
- Subscription management.

Do not duplicate functionality unnecessarily between the extension and website.

The website should provide deeper configuration, while the extension remains the fast daily workspace.

---

# PART 6 — Onboarding

Inspect existing onboarding functionality before deciding what needs to be built.

The intended experience should guide a new user through:

1. Welcome to OneReply.
2. Basic writing preferences.
3. Voice calibration.
4. Review and approval of the voice signature.
5. Extension installation and connection.
6. First successful reply.

Make onboarding simple, optional where appropriate, and easy to resume.

---

# PART 7 — Technical and Quality Requirements

- Preserve the existing Next.js architecture.
- Reuse existing API endpoints.
- Preserve Clerk authentication.
- Respect existing database ownership.
- Do not expose server-side secrets.
- Do not introduce unnecessary dependencies.
- Maintain the current working generation pipeline.
- Ensure all dashboard data is genuinely connected.
- No fake usage numbers or placeholder integrations presented as functional.
- Add proper loading, error and empty states.
- Maintain accessibility.
- Optimize page performance.
- Support mobile, tablet and desktop.
- Verify both themes.

Do not modify the Chrome extension as part of this website milestone unless a specific shared component or token change is approved.

---

# PART 8 — Execution Strategy

Work in small, reviewable stages.

### Stage 0: Research and audit

Inspect code, documentation and current UI.

Deliver a design inventory, architecture map, existing functionality assessment and proposed website direction.

No code modifications.

### Stage 1: Design foundation

Define the shared visual language and website component strategy.

Identify reusable components and missing components.

### Stage 2: Public website

Refine and implement the landing page section by section.

### Stage 3: Dashboard

Build the proper Control Plane using existing APIs and database functionality.

### Stage 4: Onboarding

Complete the first-time user journey.

### Stage 5: Production polish

Responsive checks, accessibility, performance, theme verification and functional testing.

Do not attempt all stages in one uncontrolled implementation.

---

# FIRST TASK — DO NOT SKIP

Complete Stage 0 only.

Return:

1. Current extension design system analysis.
2. Exact files and components that define its visual identity.
3. Relevant documentation reviewed.
4. Existing website assessment.
5. Existing dashboard assessment.
6. Current technical architecture.
7. Recommended website visual direction.
8. Proposed page structure.
9. Reusable components and tokens.
10. Missing functionality and production gaps.
11. A phased implementation plan.

Include specific file paths and explain the reasoning behind the proposed design.

Wait for my approval before changing source code.

**Our standard is simple: the website must feel as carefully designed as the OneReply side panel. Every detail matters.**

# OneReply — Pricing & Plan Naming Decision

**Status:** LOCKED FOR INITIAL LAUNCH  
**Decision date:** November 22, 2026

## 1. Pricing Structure

| Plan    |       Price | Availability |
| ------- | ----------: | ------------ |
| Free    |          $0 | Launch       |
| Creator | $4.99/month | Launch       |
| Legend  | Coming Soon | Future       |

## 2. Billing Policy

- Monthly billing only.
- No annual subscription at launch.
- No free trial at launch.
- No automatic introductory offers at launch.

## 3. Future Promotional Possibility

A potential future experiment:

**First month free → $4.99/month thereafter.**

This is not part of the initial launch commitment. Evaluate it later using conversion and retention data.

## 4. Plan Positioning

**Free:** For users getting started with AI-assisted replies.

**Creator:** The primary paid plan for individual X creators who want personalized replies that sound like them.

**Legend:** A future premium plan for serious, high-usage individual creators. It is not an Enterprise or Team plan.

Potential future Legend differentiators:

- Higher generation limits.
- Multiple personal voice profiles.
- Advanced personalization.
- Premium model access.

These are future possibilities, not launch promises or confirmed entitlements.

## 5. Product & UI Rules

- Use the exact plan names: Free, Creator, Legend.
- Highlight Creator as the primary paid recommendation.
- Show Legend as Coming Soon.
- Do not enable purchasing for Legend.
- Do not advertise unimplemented features as currently available.
- Keep displayed pricing consistent with actual subscription entitlements.

## 6. Decision Lock

The initial launch pricing is **Free + Creator ($4.99/month)**, with Legend displayed as a future tier.

Do not introduce annual billing, additional paid tiers, or trial mechanics until a deliberate pricing review.
