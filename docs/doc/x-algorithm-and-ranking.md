# X (Twitter) Algorithm & Conversation Ranking Reality (2026)

> **Ground Truth Reference for Reply One Architecture**  
> *Primary Code Source:* `xai-org/x-algorithm` on GitHub (`home-mixer/params/param.rs`)  
> *Last Verified:* Late 2026 production sync

---

## 1. Executive Summary

Reply One’s objective is **not** to promise users a magic algorithm hack. Instead, it aligns with how X's modern recommendation models rank replies and distribute conversational content.

Generic AI bots post generic praise (*"Great post! Totally agree 🔥"*), which triggers rapid negative user signals (mutes, blocks, downvotes). On the other hand, a reply that elicits an **author reply** or adds a genuine missing perspective activates X’s highest ranking multipliers.

---

## 2. The Core Ranking Weights: `home-mixer/params/param.rs`

In X's open-source repository (`xai-org/x-algorithm`), the scoring weights for engagement prediction live in `home-mixer/params/param.rs`. The scoring model computes a weighted sum of predicted probabilities:

$$\text{Final Score} = \sum (\text{weight}_i \times P(\text{action}_i))$$

### Modern Scoring Weights vs. Outdated Myths

| Action / Signal | Current Weight (2026 Sync) | What it Means for Reply One | Outdated 2023 Myth to Ignore |
| :--- | :--- | :--- | :--- |
| **Share via Copy Link** | **20.0** | Extremely high value; happens when replies are quotable or insightful. | Often omitted in legacy blogs. |
| **Mutual Follow Reply Boost** | **+15.0** (Total **~20.0**) | If the original author follows the user back, reply weight jumps ~28x over a like. | Misquoted as raw 75x. |
| **Reply / Quote / DM Share** | **5.0** each | A reply is scored ~7x higher than a standard like (~0.7). | The 13.5x multiplier was from the 2023 model. |
| **Follow Author** | **4.0** | Following someone from a reply conversation gives strong reach feedback. | — |
| **Repost (Retweet)** | **1.0** | Moderate value. | Often falsely claimed to be 20x. |
| **Favorite (Like)** | **0.708** | Lowest positive signal; cheap commodity. | Claimed to be 0.5 or 1.0. |
| **Bookmark** | **0.0** (No explicit weight) | Stored as user action, but not a primary ranking multiplier. | Widely cited as "the secret algorithm boost". |
| **Negative Signals** | **-31.2 to -234.0** | Mutes (-58.8), Blocks (-31.2), Not Interested (-43.2), Report (-234.0). | Negatives completely crush feed distribution. |

> [!IMPORTANT]
> **Probabilities vs. Raw Counts:**
> The code comments in `param.rs` explicitly note: these weights multiply the **model's predicted probability** that a viewer will take an action, *not* the raw count of actions. They represent optimization direction, not a linear arithmetic calculator.

---

## 3. Two Different Ranking Engines: Feeds vs. Conversations

Understanding the distinction between these two systems is critical for Reply One:

```mermaid
flowchart TD
    subgraph ForYouFeed ["1. For You Feed Recommendation (Post Distribution)"]
        A[Post Retrieval] --> B[Phoenix ML Ranker]
        B --> C[Thunder Followers Stream]
        C --> D[SimClusters Community Graph]
        D --> E[VMRanker Diversity Filter]
    end

    subgraph ConversationEngine ["2. Conversation Recommendation (Reply Ordering)"]
        F[Post Open / Thread View] --> G{Viewer Follows Replier?}
        G -- Yes --> H[Promote to Top]
        G -- No --> I{Original Author Replied?}
        I -- Yes --> J[Massive Boost: Thread Sticky]
        I -- No --> K[ML Prediction: Likelihood of Author/Viewer Engagement]
        K --> L[Filter Content Health & AI Flags]
        L --> M[Ordered Reply Stream]
    end
```

### A. The For You Feed System
- Selects which original posts enter users' timelines.
- Uses **Phoenix** (deep learning retrieval & heavy ranker), **Thunder** (in-network stream), **SimClusters** (interest communities), and **VMRanker** (diversity / de-duplication).

### B. The Conversation Ranking System (Where Reply One Lives)
X's official documentation for conversation rankings isolates specific reply-ranking signals:
1. **Viewer Relationship:** Does the person reading the thread follow the replier?
2. **Author Interaction:** **Has the original author replied to or liked the reply?** (This is the single most important in-thread ranking signal).
3. **Account Credibility:** Verification status (X Premium), account health score, phone verification.
4. **Conversation Structure:** Deep nesting vs. high-level branch replies.
5. **Content Health & Policy:** Downvoting spam, crypto-drops, repetitive bot patterns, and flagged AI text.

---

## 4. Platform Risks & Crackdown on AI Replies

Any tool automating or assisting replies on X faces severe platform scrutiny if it behaves like a bot:

1. **The "AI Generated" Downvote Signal (March 2026+):**
   - Premium users can downvote replies and select "AI Generated" as the reason.
   - Downvotes directly feed the negative ranking signals in conversation trees, sinking the reply to the collapsed "Show probable spam" section.
2. **API Reply Locking (February 24, 2026):**
   - X restricted automated API replies solely to cases where the bot was explicitly tagged or quoted. Unsolicited API auto-replies are blocked.
3. **Mass Account Purges (July 2026):**
   - X removed over 42,000 accounts engaged in chatbot reply automation.
4. **Safe Product Stance:**
   - **Assisted Drafting (Human-in-the-Loop):** Safe, compliant, and encouraged. The user reads, selects, adjusts, and presses the post button.
   - **Zero Auto-Posting:** Never automate the click to post.
   - **Anti-AI Fingerprinting:** Removing ChatGPT cliches, robotic structures, and em dashes is not just aesthetic—it prevents users from triggering the "AI Generated" downvote penalty.

---

## 5. Strategic Takeaways for Reply One

1. **Optimize for the Author's Reply:**
   - Craft replies that make the original author want to respond (a sharp question, a respectful counter-data point, a missing observation). If the author replies to you, your comment gets locked near the top of the thread.
2. **First 15–60 Minute Window:**
   - Being early on posts from creators 2x–10x your size captures the reach wave before 500 other comments bury the thread.
3. **Avoid the Negative Cliff:**
   - Neutral or polite generic replies (*"So true! 🚀"*) get skipped or muted. A reply that feels spammy generates mute/block signals (-58.8 / -31.2), destroying the user's account health.
4. **Quotability & Links:**
   - "Copy link to post" carries a massive 20.0 weight. Insightful, punchy takes get copied into group chats, Slacks, and DMs.
