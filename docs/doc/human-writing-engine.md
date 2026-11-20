# Human Writing Engine (Anti-AI Tone & Copywriting Specification)

> **Specification for Natural Human Voice & Anti-AI Guardrails**  
> *Foundational Sources:* `blader/humanizer` (WikiProject AI Cleanup), `sergebulaev/x-skills` (`voice-rules.md`), Microsoft Humanize Text Guidelines, and Saljoughian et al. (Journal of Marketing Research, 2025/2026).

---

## 1. Why Anti-AI Tone Matters on X

On X, generic AI replies are immediately recognizable to experienced users and algorithm filters alike:
- In March 2026, X introduced a downvote reporting option: **"AI Generated"**.
- Readers scroll past sycophantic praise (*"This is so insightful! 🚀"*, *"That website is so sleek! ✨ I'm curious about the design choices..."*).
- An AI-sounding reply damages the user’s personal brand and yields zero algorithmic boost because it fails to provoke a reply from the author.

The **Human Writing Engine** ensures that every generated reply feels written by an authentic human thinking on the spot—natural, concise, grounded, and stripped of ChatGPT clichés.

---

## 2. The Punctuation Law: Strict Em Dash (`—`) Elimination

The em dash (`—` or `--`) is the **#1 fingerprint of LLM-generated prose**. While normal writers use an em dash occasionally, LLMs pepper almost every multi-clause statement with one or two.

```
❌ AI Pattern:
"Skills are important—especially when the market is tight—but projects prove capability."

✅ Human Transformation:
"Skills matter most when hiring freezes hit. But verified projects are what actually get you past the screen."
```

### Replacement Rules
1. **Hard ban on em dashes (`—`) and en dashes (`–`) in short replies.**
2. Split the sentence into two shorter, punchier sentences.
3. Replace with a period (`.`), comma (`,`), colon (`:`), or parenthesis `()` if a break is essential.
4. If a contrast is needed, use conversational transitions: *"But"*, *"Though"*, or *"Except"*.

---

## 3. Vocabulary & Structural Blacklist

The following patterns trigger an immediate "AI feel" and must be blocked at generation and linted out before display.

### A. The Banned Vocabulary & Filler Phrases

| Category | Banned Words & Phrases | Why It Sounds Like AI | Human Alternative |
| :--- | :--- | :--- | :--- |
| **Inflated Significance** | *testament, pivotal, beacon, game-changer, landscape, delve, tapestry, revolutionize* | Unnatural corporate hype that nobody says on X. | Use plain nouns or drop the adjective entirely. |
| **Sycophantic Praise** | *great insights!, incredible work!, so inspiring!, absolute masterclass!, so sleek! ✨* | Empty flattery; looks like an automated engagement pod. | React with a specific detail or skip praise. |
| **Robotic Questions** | *I'm curious about your design choices..., What are your thoughts on this?, Care to share more?* | Passive filler questions designed to solicit engagement. | Ask a concrete, pointed question about a tradeoff. |
| **Synthetic Transitions** | *in today's fast-paced world, at the end of the day, it's worth noting, moreover, furthermore* | School essay transitions that waste tweet characters. | Start directly with the core claim. |
| **Hedging & Boilerplate** | *it's important to remember, depends on various factors, navigate the nuances* | LLM fear of taking a stance. | Take a definite position or point out the specific exception. |

### B. Structural AI Tells
1. **The Formulaic Contrast ("It's not X, it's Y"):**  
   *AI:* "It's not just about CGPA; it's about the relentless pursuit of skills."  
   *Human:* "CGPA opens the resume screen. Your GitHub commits actually close the offer."
2. **The "Rule of Three" (Forced Triads):**  
   LLMs love balancing sentences with three adjectives or three parallel clauses (*"fast, reliable, and scalable"*). Break this rhythm. Use two items or one sharp observation.
3. **Emoji Overload & Sparkle Clichés:**  
   Standard ChatGPT appends `✨`, `🚀`, `💡`, `🔥` at the end of every sentence. Cap emojis at 0 or 1 maximum, and only when natural to the user's voice profile.

---

## 4. Academic Conversational Framework (Saljoughian et al., JMR)

A landmark study published in the *Journal of Marketing Research* analysed nearly 1,000,000 tweets across 206,000+ conversation threads to determine how responses steer conversation. The authors established **6 Conversational Pillars**:

```mermaid
flowchart TD
    A[Human Conversation Pillars] --> B[1. Empathetic Understanding]
    A --> C[2. Positive Regard]
    A --> D[3. Topic Matching]
    A --> E[4. Linguistic Style Matching]
    A --> F[5. Presentness]
    A --> G[6. Genuineness]

    B --- B1[Acknowledge the lived difficulty or reality]
    C --- C1[Respect the author without hollow flattery]
    D --- D1[Respond to the exact thesis, not a tangent]
    E --- E1[Mirror cadence, sentence length, and vocabulary]
    F --- F1[Sound like you are reading and responding in the moment]
    G --- G1[No fabricated credentials or synthetic enthusiasm]
```

1. **Empathetic Understanding:** Validate the author's real situation before jumping to solutions (*"Getting the first version shipped after 6 months is brutal"*).
2. **Positive Regard:** Disagree or build upon the idea with respect for the author as a peer.
3. **Topic Matching:** Stick to the core post. Never pivot into an unsolicited pitch for yourself.
4. **Linguistic Style Matching:** Match the user’s informal/formal register, casing, and brevity.
5. **Presentness:** Speak as if you're standing in the room right now, not summarizing a textbook.
6. **Genuineness:** Never fabricate an experience (*"When I built my $10M SaaS..."* when the user is an indie developer).

---

## 5. Micro-Mechanics of Human X Copywriting

### Principle 1: The First 5 Words Decide Everything
In collapsed threads on X, users and algorithms only see the first line or first few words.
- **Weak:** *"I completely agree with your assessment regarding college education..."*
- **Strong:** *"9.2 CGPA gets shortlisted. Production bugs get tested."*

### Principle 2: Natural Contractions
Humans use contractions compulsively in conversational English.
- Use *"don't"*, *"won't"*, *"can't"*, *"it's"*, *"you're"*, *"we've"*.
- Uncontracted phrases (*"do not"*, *"it is"*) sound stiff and synthetic unless used for dramatic emphasis.

### Principle 3: Varied Sentence Cadence
Mix 3-word punchlines with 12-word explanations.
```
"Most startups die of indigestion, not starvation.
They build five half-baked features instead of mastering one workflow that users actually pay for."
```

### Principle 4: Deliberate Brevity (The 8-Word Power Reply)
Sometimes the most viral, respected reply is concise:
- *"Distribution solves retention only if the product works."*
- *"Clean design, but how does this handle mobile latency?"*
- *"Ran into this exact issue with Postgres connection pooling."*

---

## 6. Real Before & After Transformations (From Reply One Prototype)

### Case A: The Engineering Career Post (Screenshot 1 & 2)
*Original Post:* "It's the entry gate. System design, core CS, GenAI, projects and consistent applications help you stand out. Your CGPA might get you shortlisted. Your skills help you get hired."

| Draft Version | Text | Why It Fails / Succeeds |
| :--- | :--- | :--- |
| **Current Prototype Output (Image 1)** | *"It's wild how skills are winning over CGPA! 🤯 What specific skills do you think are becoming most important for future roles?"* | **Rating: 4/10 (AI Feel).** Generic amazement, mind-blown emoji, passive "what do you think?" question that sounds like a generic LinkedIn prompt. |
| **Humanized Expert Angle** | *"CGPA passes the HR filter. But in the technical round, shipping one production side project with real users outranks a 9.5 GPA every time."* | **Rating: 9.5/10 (Human).** Adds a concrete distinction (HR filter vs technical round), zero em dashes, punchy cadence. |
| **Humanized Direct Question** | *"Are you seeing companies relax the 7.5+ cutoff for seniors with proven GitHub repos, or is the ATS still rigid?"* | **Rating: 9/10 (High Author Engagement).** Asks an exact, grounded question the author will actually want to answer. |

---

### Case B: The Visual Website Share (Screenshot 3)
*Original Post:* "who made this ??!! 🤯 floor796.com"

| Draft Version | Text | Why It Fails / Succeeds |
| :--- | :--- | :--- |
| **Current Prototype Output (Image 3)** | *"That website is so sleek! ✨ I'm curious about the design choices that make it feel so intuitive to navigate."* | **Rating: 2/10 (Pure ChatGPT Slop).** "Sleek! ✨", "curious about design choices" — nobody tweets this. Looks like a bot spamming for impressions. |
| **Humanized Callback Reaction** | *"floor796 is an insane pixel-art rabbit hole. Someone spent years animating every single apartment room in that building."* | **Rating: 9.5/10 (Human).** Shows actual knowledge of what floor796 is (pixel animation), adds context, sounds authentic. |
| **Humanized Punchy Take** | *"Pure early-internet passion project energy. The fact that it doesn't try to sell anything makes it 10x better."* | **Rating: 9/10 (Human).** Natural voice, zeroes in on why people love it. |

---

## 7. Deterministic Anti-AI Linter Rules (Pre-Render Filter)

Before any reply is shown to the user, pass it through these deterministic regex checks:

```javascript
// Quick Anti-AI Checks
const ANTI_AI_RULES = [
  { test: /—|–/g, fix: "Remove em dash / split into sentences" },
  { test: /\b(testament|delve|tapestry|beacon|pivotal|game-changer|landscape)\b/i, fix: "Strip AI vocabulary" },
  { test: /^(great post|incredible insights|love this|so sleek!)\b/i, fix: "Strip hollow praise opener" },
  { test: /what are your thoughts\?$/i, fix: "Replace with specific tradeoff question or statement" },
  { test: /✨/g, fix: "Remove sparkle cliché emoji" }
];
```
