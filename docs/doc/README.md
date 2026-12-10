# OneReply project docs

OneReply is a small, human-controlled writing companion for replies on X. These docs capture the product intent and the current prototype as of 2026-11-16.

- [Product brief](product-brief.md): problem, audience, principles, and intended experience.
- [Current prototype](prototype-status.md): implemented pieces, setup, and known issues.
- [Voice context design](voice-context.md): how one-time style adoption and reusable profile should work.
- [Decisions and open questions](decisions.md): settled choices and items to discuss before the next implementation pass.
- [UI & Voice Adoption Refactoring Report](ui-voice-refactor-report.md): documentation of the 2026-11-16 refactor separating daily drafting from Voice Studio.
- [Production Reply Engine Implementation Report](production-reply-engine-report.md): implementation of single-pass reply orchestration, rich post extraction, deterministic anti-AI linter, stale draft clearing, and 1-tap refine pills.
- [Website & Control Plane Redesign Blueprint](../working/website-redesign-blueprint.md): 2026-11-25 website UI overhaul (`apps/web/`), Wensity Free primitive integration record, and Pass 2 enhancement backlog.

### Strategy, Algorithm & Copywriting Research (New)

- [X Algorithm & Ranking Reality](x-algorithm-and-ranking.md): verified 2026 scoring weights (`param.rs`), conversation ranker vs For You feed, and negative penalties.
- [Human Writing Engine](human-writing-engine.md): strict em dash removal, anti-AI vocabulary filter, JMR conversational psychology, and before/after comparisons.
- [X Reply Strategy Engine](x-reply-strategy-engine.md): the 7 proven reply archetypes, post categorization, and opportunity evaluation.
- [Reply Orchestration Architecture](reply-orchestration-architecture.md): end-to-end single-pass prompt pipeline, deterministic linting, and quality scoring rubric.
- [Skills Inventory & Download Guide](skills-inventory-and-downloads.md): catalog of external skills (`x-skills`, `humanizer`), GitHub repos, and download instructions.

### Reviews (external / AI-assisted)

- [Grok improvement recommendations](grok-improvement-recommendations.md): prioritized engineering, security, and product improvements from a Grok (xAI) codebase review in Cursor, 2026-12-10.

The docs describe the intended product separately from what the prototype has actually demonstrated. Do not treat X page scraping as reliable until verified against current X UI behavior.
