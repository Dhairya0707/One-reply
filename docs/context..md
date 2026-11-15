Analyzed context.md:L1-106
Ran list files in docs directory
Ran list project root
Analyzed x_reply_assistant_strategy.md:L1-70

At its core, **[OneReply](file:///Users/dhairyadarji/Developer/more-projects/OneReply/docs/context.md#L10-L20)** aims to solve the **"AI slop"** problem on X (Twitter).

Most existing AI reply tools act like spam bots: they generate generic, soulless replies (_"Great insight! Completely agree! 🚀"_) and auto-post them.

### What We Want to Achieve

We want to build a **fast, personalized AI writing companion for X** that helps you articulate your own thoughts in your own authentic voice—with **zero spam, zero generic filler, and 100% human control**.

---

### The Core Loop (What the user actually experiences)

As outlined in [docs/context.md](file:///Users/dhairyadarji/Developer/more-projects/OneReply/docs/context.md#L15-L18):

$$\text{Open X} \longrightarrow \text{Detect Post} \longrightarrow \text{Drop a Quick Take} \longrightarrow \text{Generate in Personal Voice} \longrightarrow \text{Review, Edit \& Copy}$$

1. **You browse X:** The Chrome Extension sits docked in Chrome's Side Panel.
2. **Context Detection:** It automatically identifies the tweet you're reading (on `/status/` pages or your viewport).
3. **Your Raw Input:** You don't ask it to think for you; you give it your raw take (e.g., _"disagree, latency matters way more than throughput for mobile"_).
4. **Voice-Matched Generation:** Powered server-side by Google Gemini, it shapes your rough point into a polished reply calibrated to **your writing style** (tone, sentence length, vocabulary).
5. **Human Review:** You check it, tweak if needed, and manually copy/post.

---

### What OneReply Is vs. What It Is NOT

| What We Are Building                                        | What We Are NOT Building                                 |
| :---------------------------------------------------------- | :------------------------------------------------------- |
| **A personal writing assistant**                            | No autonomous bots or auto-posters                       |
| **Focused exclusively on X** (brevity, conversational flow) | No bloated multi-platform schedulers (LinkedIn, Threads) |
| **User intent + personalized voice**                        | No robotic, generic AI praise or thread summaries        |
| **Clean, non-intrusive Side Panel UI**                      | No messy DOM injections breaking the X web interface     |

### The Two Core Pieces of the System

1. **The Web App (`web/`):** Next.js 16 app where users calibrate their personal voice profile, manage their account with Clerk, and handle server-side API generation via Google Gemini (`@google/genai`).
2. **The Chrome Extension (`extension/`):** A Manifest V3 Chrome Side Panel that detects the active post on X and serves as the daily drafting companion.
