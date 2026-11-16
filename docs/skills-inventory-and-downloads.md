# Skills Inventory, Online Resources & Download Guide

> **Curated Catalog of External Skills, Repositories, and Integration Paths for Reply One**

---

## 1. Top Recommended Skills & Repositories

| Priority | Skill / Repository | Source URL | License | Best Parts to Use | What to Skip / Caveat |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **P1** | **`sergebulaev/x-skills`** | `https://github.com/sergebulaev/x-skills` | MIT | `x-reply-drafter/SKILL.md`, `references/voice-rules.md`, `references/hook-formulas.md`. Outstanding for X-specific reply drafting and voice rules. | Outdated algorithm heuristics file (uses 2023 numbers). Use its voice and reply craft, not its algorithm file. |
| **P1** | **`blader/humanizer`** | `https://github.com/blader/humanizer` | MIT | `SKILL.md` (based on Wikipedia WikiProject AI Cleanup "Signs of AI writing"). Excellent detection of inflated significance, vague attributions, and triads. | Written for long-form essays/prose. Must be adapted for strict brevity and tight 280-character constraints. |
| **P2** | **`xai-org/x-algorithm`** | `https://github.com/xai-org/x-algorithm` | AGPL-3.0 | `home-mixer/params/param.rs` — the ground-truth weights for replies, mutual follow boost, and negative flags. | Complex Rust codebase; only reference the scoring weights and ranking pipeline. |
| **P2** | **`X Agent Skill`** | GitHub / Claude Skills | Open | `/x-comment`, `/x-human`, `/x-viral` | Single-commit early prototype; use as reference inspiration rather than production code. |
| **P3** | **`blader/anti-slop`** & variants | GitHub / skills.cat | MIT | Additional regex tables and prompt filters targeting LLM cliches. | Redundant with `humanizer`. |

---

## 2. Research & Documentation References

1. **Official X Recommendation Architecture:**
   - Repo: [github.com/xai-org/x-algorithm](https://github.com/xai-org/x-algorithm)
   - Home Mixer params: `home-mixer/params/param.rs`
   - Covers: Phoenix ML ranker, Thunder followers stream, SimClusters, and VMRanker.
2. **X Conversation Ranking Signals:**
   - Official Documentation on Conversation Ordering and Reply Trees.
   - Key finding: In-thread ranking is dominated by whether the viewer follows the replier and whether the **original author replied** to the comment.
3. **Microsoft: How to Humanize AI Text:**
   - Focus: Sentence variance, natural punctuation, avoiding mechanical cadence, matching conversational tone.
4. **Academic Research (Journal of Marketing Research):**
   - Title: *How Firms Can Steer Social Media Conversations* (Saljoughian, Hewett, van Heerde, Rand, 2025/2026).
   - Core finding: 6 conversational pillars (Empathetic understanding, Positive regard, Topic matching, Linguistic style matching, Presentness, Genuineness) drive high-quality continuing engagement.
5. **Empirical Reply Case Studies:**
   - *ReplyGuy:* Analysis of 50,000+ top human replies on X.
   - *Kalen:* Empirical study of 2,000+ most-liked replies and comment length distributions.
   - *Twick:* The "Belongs only under this post" specificity heuristic.
   - *Posteora:* The 70/30 reply rule and compounding engagement loops.
   - *ClimbX:* Twitter Reply Guy Strategy (2026 timing and account targeting).

---

## 3. How to Download & Vendor External Skills

If you want to clone the external repositories locally for deep reference or tooling integration, you can store them in a local `skills/external/` directory.

### Quick Clone Commands (Terminal)

```bash
# Navigate to the workspace root
cd /Users/dhairyadarji/Developer/more-projects/One-reply-dm

# Create external skills directory
mkdir -p skills/external

# Clone sergebulaev/x-skills (Best X-specific reply drafter & voice rules)
git clone https://github.com/sergebulaev/x-skills.git skills/external/x-skills

# Clone blader/humanizer (Industry standard anti-AI writing skill)
git clone https://github.com/blader/humanizer.git skills/external/humanizer
```

> [!NOTE]
> If you prefer not to bloat the repository with git subtrees or external vendor code, you do not need to download them directly. All core rules, prompts, regex tables, and heuristics from these repositories have already been extracted, refined, and documented in:
> - `docs/human-writing-engine.md`
> - `docs/x-reply-strategy-engine.md`
> - `docs/reply-orchestration-architecture.md`
> - `docs/x-algorithm-and-ranking.md`

---

## 4. Proposed Reply One Native Skills Architecture

Rather than copying third-party skills verbatim, Reply One will use three purpose-built native skills designed specifically for our Chrome extension orchestration:

```
skills/
├── human-writing/
│   ├── SKILL.md                 # Anti-AI rules, zero em-dash policy, banned tokens, sentence cadence
│   └── banned-tokens.json       # Fast JSON array of words/phrases for instant client-side linting
│
├── x-reply-strategy/
│   ├── SKILL.md                 # The 7 reply archetypes, specificity tests, author-reply triggers
│   └── post-categories.json     # Heuristic keywords for post classification
│
└── reply-opportunity/
    ├── SKILL.md                 # 6-dimension opportunity matrix (relevance, timing, room, risk)
    └── evaluation-rubric.md     # 100-point scoring framework for generated drafts
```

---

## 5. Next Steps & Recommendation

1. **Review the Compiled Docs:**
   - Read through the newly created documents in `docs/` to confirm that all strategic, algorithmic, and humanization requirements match your vision.
2. **Download External Repositories (Optional):**
   - If you would like the external skills downloaded into `skills/external/`, let me know and I can run the clone commands for you.
3. **When Ready to Code (Next Phase):**
   - We will upgrade `extension/service-worker.js` and `extension/sidepanel.js` with the master orchestration prompt and client-side anti-AI linter—**without breaking existing features**!
