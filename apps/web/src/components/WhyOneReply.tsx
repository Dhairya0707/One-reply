"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowUpRight, PenLine } from "lucide-react";
import { OneReplyMark } from "./OneReplyMark";
import { XMark } from "./XMark";

const EXAMPLES = [
  {
    id: "billing",
    label: "Billing rewrite",
    author: "Devon Brooks",
    handle: "@devon_builds",
    avatar: "/demo/avatar-devon.jpg",
    post: "Moving idempotency keys out of memory into Postgres made retries boring again.",
    note: "postgres keys saved me twice last month",
    generic:
      "Spot on! Moving to Postgres for idempotency is such a game-changer for reliability and scale. Congrats on shipping!",
    genericCaption: "Generic praise. Leaves out what you actually wanted to say.",
    oneReply:
      "Idempotency keys in Postgres saved me twice last month too. Once billing state lives in the DB, retries stop being scary.",
    oneReplyCaption: "Uses your note and the thread. Ready inside X’s reply box.",
  },
  {
    id: "signup",
    label: "Signup flow",
    author: "Maya Lin",
    handle: "@mayalin",
    avatar: "/demo/avatar-maya.jpg",
    post: "We cut signup from 6 screens to 2. What’s the first field you’d drop?",
    note: "skip team name until first invite",
    generic:
      "Love this approach! Streamlining onboarding is a huge unlock for activation and user delight. Thanks for sharing!",
    genericCaption: "Buzzwords and empty applause. Never answers her question.",
    oneReply:
      "I’d skip the team name until the first invite. Asking for it upfront slows people down before they’ve seen the product.",
    oneReplyCaption: "Answers directly in your own words. Nothing posts until you hit Reply.",
  },
  {
    id: "copy",
    label: "Button copy",
    author: "Elena Brooks",
    handle: "@elena_craft",
    avatar: "/demo/avatar-elena.jpg",
    post: "Most teams don’t need a redesign. They need clearer words on the buttons they already have.",
    note: "renaming one cta lifted signups more than our hero rewrite",
    generic:
      "Couldn’t agree more! Clear microcopy is truly the unsung hero of modern product craft. Great insight!",
    genericCaption: "Sounds like every other AI reply in the feed.",
    oneReply:
      "Same here. Renaming one CTA lifted our signups more than rewriting the whole hero ever did.",
    oneReplyCaption: "Grounded in your real example. Short enough to actually get a reply back.",
  },
] as const;

const PILLARS = [
  [
    "Stays in the thread",
    "Reads the post, quote, and surrounding replies right beside X instead of making you copy-paste into another tab.",
  ],
  [
    "Starts from your take",
    "Turns a few rough words into a clear reply without inventing fake stories or empty praise.",
  ],
  [
    "Keeps your voice",
    "Applies your Voice Studio notes on every draft so replies read like you wrote them on a good day.",
  ],
] as const;

function useEditorialStream(text: string, triggerKey: string) {
  const words = text.split(/\s+/);
  const [state, setState] = useState({
    phase: "idle" as "idle" | "preparing" | "streaming",
    count: words.length,
  });
  const prevKey = useRef(triggerKey);

  useEffect(() => {
    const total = text.split(/\s+/).length;
    if (prevKey.current === triggerKey) {
      setState({ phase: "idle", count: total });
      return;
    }
    prevKey.current = triggerKey;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setState({ phase: "idle", count: total });
      return;
    }

    setState({ phase: "preparing", count: 0 });
    let intervalId: number | null = null;
    let settleId: number | null = null;

    const prepId = window.setTimeout(() => {
      let current = 1;
      setState({ phase: "streaming", count: 1 });
      intervalId = window.setInterval(() => {
        current += 1;
        if (current <= total) {
          setState({ phase: "streaming", count: current });
        } else {
          if (intervalId !== null) window.clearInterval(intervalId);
          settleId = window.setTimeout(() => {
            setState({ phase: "idle", count: total });
          }, 320);
        }
      }, 48);
    }, 200);

    return () => {
      window.clearTimeout(prepId);
      if (intervalId !== null) window.clearInterval(intervalId);
      if (settleId !== null) window.clearTimeout(settleId);
    };
  }, [text, triggerKey]);

  return {
    phase: state.phase,
    shownWords: words.slice(0, state.count),
  };
}

export function WhyOneReply() {
  const [exampleId, setExampleId] = useState<string>(EXAMPLES[0].id);
  const active = EXAMPLES.find((e) => e.id === exampleId) ?? EXAMPLES[0];
  const { phase, shownWords } = useEditorialStream(active.oneReply, active.id);

  return (
    <section
      id="why-onereply"
      className="vs-section"
      aria-labelledby="vs-title"
    >
      <div className="vs-header">
        <h2 id="vs-title">
          Why not just <em>use ChatGPT?</em>
        </h2>
        <div className="vs-sub">
          <p>
            A general chat tab can’t see the thread, doesn’t know how you write,
            and turns a quick reply into five copy-paste steps.
          </p>
          <a href="/vs/chatgpt">
            Full ChatGPT comparison <ArrowUpRight size={15} aria-hidden />
          </a>
        </div>
      </div>

      <div className="vs-sheet">
        <div className="vs-context">
          <div className="vs-post">
            <Image
              src={active.avatar}
              width={36}
              height={36}
              alt=""
              unoptimized
            />
            <div className="vs-post-copy">
              <div className="vs-post-meta">
                <b>{active.author}</b>
                <span>{active.handle}</span>
                <XMark size={14} />
              </div>
              <p>{active.post}</p>
            </div>
          </div>

          <div className="vs-take">
            <small>
              <PenLine size={13} aria-hidden /> Your rough note
            </small>
            <span>{active.note}</span>
          </div>
        </div>

        <div className="vs-columns">
          <div className="vs-pane vs-generic">
            <div className="vs-pane-label">
              <b>ChatGPT</b>
              <span>Copy, switch tabs, prompt, paste</span>
            </div>
            <blockquote className="vs-quote">{active.generic}</blockquote>
            <p className="vs-caption">{active.genericCaption}</p>
          </div>

          <div className="vs-pane vs-ours">
            <div className="vs-pane-label">
              <b>
                <OneReplyMark size={15} /> OneReply
              </b>
              <span>Drafted right beside the post</span>
            </div>

            <div className="vs-quote-wrap" aria-live="polite">
              {phase === "preparing" ? (
                <div className="polarity-slots" aria-hidden="true">
                  <div className="polarity-slot-row">
                    <span className="polarity-slot" style={{ width: 72 }} />
                    <span className="polarity-slot" style={{ width: 108 }} />
                    <span className="polarity-slot" style={{ width: 64 }} />
                  </div>
                  <div className="polarity-slot-row">
                    <span className="polarity-slot" style={{ width: 96 }} />
                    <span className="polarity-slot" style={{ width: 58 }} />
                    <span className="polarity-slot" style={{ width: 84 }} />
                  </div>
                </div>
              ) : (
                <blockquote className="vs-quote">
                  {shownWords.map((word, idx) => (
                    <Fragment key={`${active.id}-${idx}`}>
                      {idx > 0 ? " " : null}
                      <span
                        className={
                          phase === "streaming"
                            ? idx % 2 === 0
                              ? "dl-polarity-token dl-polarity-north"
                              : "dl-polarity-token dl-polarity-south"
                            : undefined
                        }
                      >
                        {word}
                      </span>
                    </Fragment>
                  ))}
                  {phase === "streaming" ? (
                    <span className="stream-caret" aria-hidden="true" />
                  ) : null}
                </blockquote>
              )}
            </div>

            <p className="vs-caption">{active.oneReplyCaption}</p>
          </div>
        </div>

        <div className="vs-switcher" role="tablist" aria-label="Sample posts">
          <span className="vs-switch-label">Try another post</span>
          <div className="vs-switch-group">
            {EXAMPLES.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active.id === item.id}
                onClick={() => setExampleId(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="vs-pillars">
        {PILLARS.map(([title, detail]) => (
          <div key={title}>
            <h3>{title}</h3>
            <p>{detail}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
