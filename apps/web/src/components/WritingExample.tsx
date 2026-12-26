"use client";

import { Fragment, useEffect, useState, useRef } from "react";
import Image from "next/image";
import {
  Check,
  Copy,
  ArrowUpRight,
  PenLine,
  Reply,
  NotebookPen,
  Lock,
  MessageCircle,
  Repeat2,
  Heart,
  Share,
  CornerDownLeft,
  SpellCheck,
  Minimize2,
  Maximize2,
  RefreshCw,
  Coffee,
  Smile,
  BriefcaseBusiness,
  Zap,
  Undo2,
} from "lucide-react";
import { XMark } from "./XMark";
import { Card } from "./wensity/card";
import { Tabs, TabsList, TabsTrigger } from "./wensity/tabs";
import { Textarea } from "./wensity/text-area";
import { Button } from "./wensity/button";
import { OneReplyMark } from "./OneReplyMark";

const edits = [
  [
    "Draft",
    "Skip the team name at signup. Ask for it when they invite their first teammate.",
  ],
  ["Shorter", "Save the team name for the first invite."],
  ["Add humor", "Let me use the product before I have to name a whole team."],
];

function usePolarityStream(
  targetText: string,
  triggerKey: string,
  animateOnMount = false,
) {
  const [state, setState] = useState<{
    phase: "idle" | "preparing" | "streaming";
    words: string[];
  }>({
    phase: "idle",
    words: targetText ? targetText.split(" ") : [],
  });
  const prevKeyRef = useRef(animateOnMount ? "" : triggerKey);

  useEffect(() => {
    if (prevKeyRef.current === triggerKey) {
      setState({
        phase: "idle",
        words: targetText ? targetText.split(" ") : [],
      });
      return;
    }
    prevKeyRef.current = triggerKey;

    const words = targetText.trim() ? targetText.trim().split(/\s+/) : [];
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || words.length <= 1) {
      setState({ phase: "idle", words });
      return;
    }

    setState({ phase: "preparing", words: [] });
    let intervalId: number | null = null;
    let settleId: number | null = null;

    const prepId = window.setTimeout(() => {
      let idx = 1;
      setState({ phase: "streaming", words: words.slice(0, 1) });

      intervalId = window.setInterval(() => {
        idx += 1;
        if (idx <= words.length) {
          setState({ phase: "streaming", words: words.slice(0, idx) });
        } else {
          if (intervalId !== null) window.clearInterval(intervalId);
          settleId = window.setTimeout(() => {
            setState({ phase: "idle", words });
          }, 340);
        }
      }, 52);
    }, 240);

    return () => {
      window.clearTimeout(prepId);
      if (intervalId !== null) window.clearInterval(intervalId);
      if (settleId !== null) window.clearTimeout(settleId);
    };
  }, [targetText, triggerKey]);

  const cancel = () => {
    prevKeyRef.current = triggerKey;
    setState({
      phase: "idle",
      words: targetText ? targetText.split(" ") : [],
    });
  };

  return { ...state, cancel };
}

function PolaritySlots() {
  return (
    <div className="polarity-slots" aria-hidden="true">
      <div className="polarity-slot-row">
        <span className="polarity-slot" style={{ width: 62 }} />
        <span className="polarity-slot" style={{ width: 92 }} />
        <span className="polarity-slot" style={{ width: 48 }} />
        <span className="polarity-slot" style={{ width: 70 }} />
      </div>
      <div className="polarity-slot-row">
        <span className="polarity-slot" style={{ width: 84 }} />
        <span className="polarity-slot" style={{ width: 54 }} />
        <span className="polarity-slot" style={{ width: 76 }} />
      </div>
    </div>
  );
}

function StreamedText({
  text,
  triggerKey,
  className,
  animateOnMount = false,
}: {
  text: string;
  triggerKey: string;
  className?: string;
  animateOnMount?: boolean;
}) {
  const { phase, words } = usePolarityStream(text, triggerKey, animateOnMount);

  return (
    <div className={className} aria-live="polite">
      {phase === "preparing" ? (
        <PolaritySlots />
      ) : (
        <p>
          {words.map((word, idx) => (
            <Fragment key={`${triggerKey}-${idx}`}>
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
        </p>
      )}
    </div>
  );
}

export function WritingExample() {
  const [inserted, setInserted] = useState("");
  const [justInserted, setJustInserted] = useState(false);
  const [panelHighlight, setPanelHighlight] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const replyBox = useRef<HTMLDivElement>(null);
  const [drafts, setDrafts] = useState(() => Object.fromEntries(edits));
  const [edit, setEdit] = useState("Draft");
  const [status, setStatus] = useState("Copy");
  const {
    phase: draftPhase,
    words: draftWords,
    cancel: cancelDraftStream,
  } = usePolarityStream(drafts[edit], edit);
  const draftBusy = draftPhase !== "idle";

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("Copied");
    } catch {
      setStatus("Select text to copy");
    }
  }

  function focusDraftPanel() {
    cancelDraftStream();
    setPanelHighlight(true);
    const textarea = panelRef.current?.querySelector("textarea");
    textarea?.focus();
    window.setTimeout(() => setPanelHighlight(false), 650);
  }

  function handleInsert() {
    setInserted(drafts[edit]);
    setJustInserted(true);
    replyBox.current?.focus();
    window.setTimeout(() => setJustInserted(false), 1800);
  }

  const charCount = drafts[edit].length;

  return (
    <section
      className="sample"
      id="demo"
      aria-label="Interactive side panel preview"
    >
      <div className="mockbar">
        <span className="traffic" aria-hidden="true" />
        <span className="url-bar">
          <Lock size={12} aria-hidden />
          x.com/mayalin/status/18649
        </span>
        <span className="ext-pin" aria-hidden="true" title="OneReply extension">
          <OneReplyMark size={13} />
        </span>
      </div>
      <div className="split">
        <div className="source">
          <div className="person">
            <Image
              src="/demo/avatar-maya.jpg"
              alt=""
              width={42}
              height={42}
              unoptimized
            />
            <div>
              <b>Maya Lin</b>
              <small>@mayalin</small>
            </div>
            <XMark />
          </div>
          <p>
            We cut signup from 6 screens to 2. What’s the first field you’d
            drop?
          </p>
          <div className="post-actions">
            <MessageCircle />
            <Repeat2 />
            <Heart />
            <Button
              variant="ghost"
              size="icon"
              aria-label="Focus OneReply draft"
              title="Draft with OneReply"
              onClick={focusDraftPanel}
            >
              <OneReplyMark size={18} />
            </Button>
            <Share />
          </div>
          <div
            ref={replyBox}
            tabIndex={-1}
            className={
              inserted ? "sample-composer has-reply" : "sample-composer"
            }
            aria-live="polite"
          >
            <Image
              src="/demo/avatar-user.jpg"
              width={32}
              height={32}
              alt=""
              unoptimized
            />
            <div>
              {inserted || "Post your reply"}
              {inserted && (
                <small>
                  Ready in reply box. Nothing posts until you click Reply.
                </small>
              )}
            </div>
          </div>
        </div>
        <div
          ref={panelRef}
          className={panelHighlight ? "draft highlighted" : "draft"}
          id="demo-panel"
        >
          <div className="person">
            <OneReplyMark size={19} />
            <b>OneReply</b>
            <span
              className={
                draftBusy
                  ? "char-count drafting"
                  : charCount > 280
                    ? "char-count over"
                    : "char-count"
              }
            >
              {draftBusy ? "Drafting…" : `${charCount} / 280`}
            </span>
          </div>
          <div className="note">
            <small>
              <PenLine aria-hidden size={14} />
              Your take
            </small>
            skip the team name until first invite
          </div>
          <Tabs
            value={edit}
            onValueChange={(v) => {
              setEdit(v);
              setStatus("Copy");
            }}
            variant="segmented"
          >
            <div className="draft-field">
              <div className="draft-stage">
                <Textarea
                  variant="ghost"
                  aria-label="Edit your reply"
                  placeholder="Write your own reply…"
                  rows={4}
                  resize="none"
                  className={draftBusy ? "is-streaming" : undefined}
                  value={drafts[edit]}
                  onFocus={() => {
                    if (draftBusy) cancelDraftStream();
                  }}
                  onChange={(event) => {
                    setDrafts({ ...drafts, [edit]: event.target.value });
                    setStatus("Copy");
                  }}
                />
                {draftPhase === "preparing" ? (
                  <div className="draft-overlay" aria-hidden="true">
                    <PolaritySlots />
                  </div>
                ) : null}
                {draftPhase === "streaming" ? (
                  <div className="draft-overlay" aria-live="polite">
                    {draftWords.map((word, idx) => (
                      <Fragment key={`${edit}-${idx}`}>
                        {idx > 0 ? " " : null}
                        <span
                          className={
                            idx % 2 === 0
                              ? "dl-polarity-token dl-polarity-north"
                              : "dl-polarity-token dl-polarity-south"
                          }
                        >
                          {word}
                        </span>
                      </Fragment>
                    ))}
                    <span className="stream-caret" aria-hidden="true" />
                  </div>
                ) : null}
              </div>
            </div>
            <div className="tools">
              <TabsList aria-label="Edit the reply">
                {edits.map(([label]) => (
                  <TabsTrigger value={label} key={label}>
                    {label}
                  </TabsTrigger>
                ))}
              </TabsList>
              <Button
                variant="ghost"
                size="sm"
                className="!text-[#194c82]"
                disabled={!drafts[edit].trim()}
                onClick={() => copy(drafts[edit])}
              >
                {status === "Copied" ? <Check /> : <Copy />}
                {status}
              </Button>
            </div>
          </Tabs>
          <Button
            className="ink-btn compact insert-demo"
            disabled={!drafts[edit].trim()}
            onClick={handleInsert}
          >
            {justInserted ? <Check aria-hidden /> : <CornerDownLeft aria-hidden />}
            {justInserted ? "Inserted" : "Insert into reply"}
          </Button>
        </div>
      </div>
    </section>
  );
}
const roughReply =
  "i think we should probably let people try the app first before we ask them to name there team";
const inlineEdits = [
  [
    "Fix grammar",
    SpellCheck,
    "I think we should probably let people try the app first before we ask them to name their team.",
  ],
  ["Shorter", Minimize2, "Let people try the app before naming their team."],
  [
    "Longer",
    Maximize2,
    "I’d let people try the app first. Once they’ve explored it and want to invite someone, asking for a team name makes more sense.",
  ],
  [
    "Rephrase",
    RefreshCw,
    "What if naming the team came after the first chance to use the app?",
  ],
  [
    "Casual",
    Coffee,
    "i’d let people poke around the app a bit before asking for a team name",
  ],
  [
    "Witty",
    Smile,
    "Let me meet the app before we start naming things together.",
  ],
  [
    "Professional",
    BriefcaseBusiness,
    "I’d move the team name field out of signup so people can explore the app first.",
  ],
  ["Bolder", Zap, "Drop the team name field. Let people use the app first."],
] as const;

const quickPrompt = {
  label: "End with a question",
  result:
    "I’d let people try the app before asking for a team name. Which step caused the biggest drop-off for you?",
};

function InlineTools() {
  const [preview, setPreview] = useState<string | null>("Shorter");
  const [applied, setApplied] = useState<string | null>(null);
  const [interacted, setInteracted] = useState(false);
  const suggestion =
    preview === quickPrompt.label
      ? ([quickPrompt.label, PenLine, quickPrompt.result] as const)
      : inlineEdits.find(([name]) => name === preview);
  const currentReply = applied ?? roughReply;

  function choosePreview(name: string) {
    setInteracted(true);
    setPreview(name);
  }

  return (
    <section className="inline-tour" id="inline-tools">
      <div className="inline-info">
        <h2>
          Your writing partner, <em>right on X.</em>
        </h2>
        <p>
          Already have a take? Write it straight into X’s composer and let
          OneReply sharpen it. Fix grammar, tighten wording, shift the tone, or
          type a quick instruction without leaving the box.
        </p>
        <p>
          Pick an edit to preview the rewrite. <strong>Apply</strong> swaps it
          into your reply. <strong>Dismiss</strong> keeps your draft.
        </p>
        <p className="inline-tip">
          <PenLine size={17} aria-hidden /> Works for replies and new posts,
          keeping your own point intact.
        </p>
      </div>
      <Card className="inline-box">
        <div className="inline-parent">
          <div className="inline-thread-col">
            <Image
              src="/demo/avatar-maya.jpg"
              width={32}
              height={32}
              alt=""
              unoptimized
            />
            <span className="thread-line" aria-hidden="true" />
          </div>
          <div className="inline-parent-body">
            <div className="inline-parent-meta">
              <b>Maya Lin</b>
              <span>@mayalin</span>
              <XMark size={15} />
            </div>
            <p>
              We cut signup from 6 screens to 2. What’s the first field you’d
              drop?
            </p>
          </div>
        </div>

        <div className="inline-composer-row">
          <Image
            src="/demo/avatar-user.jpg"
            width={34}
            height={34}
            alt=""
            unoptimized
          />
          <div className="inline-composer-body">
            <div className="inline-composer-meta">
              <span>Your draft</span>
              <small className="char-count">{currentReply.length} / 280</small>
            </div>
            <p aria-live="polite">{currentReply}</p>
          </div>
        </div>

        {applied ? (
          <div className="done">
            <span>
              <Check size={16} aria-hidden /> Reply updated
            </span>
            <Button variant="ghost" size="sm" onClick={() => setApplied(null)}>
              <Undo2 aria-hidden />
              Undo
            </Button>
          </div>
        ) : (
          <>
            <div className="inline-panel">
              <div
                className="inline-choices"
                role="group"
                aria-label="Enhance your draft"
              >
                {inlineEdits.map(([name, Icon]) => (
                  <Button
                    key={name}
                    size="sm"
                    variant="ghost"
                    aria-pressed={preview === name}
                    onClick={() => choosePreview(name)}
                  >
                    <Icon aria-hidden />
                    {name}
                  </Button>
                ))}
              </div>
              <button
                type="button"
                className="inline-prompt"
                aria-pressed={preview === quickPrompt.label}
                onClick={() => choosePreview(quickPrompt.label)}
              >
                <PenLine size={14} aria-hidden />
                <span>Quick instruction: “{quickPrompt.label}”</span>
                <small>Try</small>
              </button>
            </div>
            {suggestion && (
              <div className="suggestion">
                <span>
                  <OneReplyMark size={15} />
                  {suggestion[0]}
                </span>
                <StreamedText
                  text={suggestion[2]}
                  triggerKey={suggestion[0]}
                  animateOnMount={interacted}
                  className="suggestion-text"
                />
                <div>
                  <Button
                    className="ink-btn compact"
                    onClick={() => {
                      setApplied(suggestion[2]);
                      setPreview(null);
                    }}
                  >
                    Apply
                  </Button>
                  <Button variant="ghost" onClick={() => setPreview(null)}>
                    Dismiss
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </Card>
    </section>
  );
}

const steps = [
  [
    "Open a post on X",
    "Select the OneReply icon next to Share. Chrome’s side panel opens with the post and thread in view.",
  ],
  [
    "Add your take",
    "A few words are enough. Select Draft reply to turn your idea into a sentence, or leave the note blank for a suggestion.",
  ],
  [
    "Review it on X",
    "Edit the draft, then choose Insert into reply. OneReply puts the text in X’s reply box. You decide whether to post.",
  ],
];

const voices = [
  [
    "Direct",
    "Start with the answer. Keep it short.",
    "I write the last line first. It gives me a target.",
  ],
  [
    "Casual",
    "Lowercase, like I’m texting a friend.",
    "i start at the end lol. way easier once i know where i’m going",
  ],
  [
    "Curious",
    "Share what I do, then ask a question.",
    "I write the last line first. Do you usually get stuck on the opening or the idea itself?",
  ],
];

export function Features() {
  const [voice, setVoice] = useState<string>(voices[0][0]);
  const activeVoice = voices.find(([name]) => name === voice) ?? voices[0];

  return (
    <>
      <section id="how-it-works" className="chapter">
        <h2>
          From post <em>to reply.</em>
        </h2>
        <p className="lead">
          Stay on X instead of switching tabs, copying a thread and explaining
          it to a chatbot.
        </p>
        <div className="story">
          <ol>
            {steps.map(([title, detail], index) => (
              <li key={title}>
                <span aria-hidden>{index + 1}</span>
                <div>
                  <h3>{title}</h3>
                  <p>{detail}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="thread-scene">
            <Card className="conversation">
              <div className="author">
                <Image
                  src="/demo/avatar-devon.jpg"
                  width={34}
                  height={34}
                  alt=""
                  unoptimized
                />
                Devon <XMark size={16} />
              </div>
              <p>How do you get unstuck on a first draft?</p>
              <div className="thought">
                <PenLine size={15} aria-hidden /> Your take
              </div>
              <p className="hand">write the last line first</p>
              <div className="author">
                <OneReplyMark size={19} />
                Suggested reply
              </div>
              <p>
                I write the last line first. Then I know where I’m going, even
                if the opening is a mess.
              </p>
            </Card>
          </div>
        </div>
      </section>
      <InlineTools />
      <section id="features" className="voice-story">
        <div className="voice-intro">
          <h2>
            What makes it <em>sound like you?</em>
          </h2>
          <p>
            Give Voice Studio examples of your writing. Review the style notes
            it creates, change anything that feels off, and save them for future
            drafts.
          </p>
          <p>
            Try three ways to answer “How do you get unstuck on a first draft?”
          </p>
          <a href="/help">
            Explore the setup guide <ArrowUpRight size={16} aria-hidden />
          </a>
        </div>
        <Card className="voice-page">
          <Tabs
            value={voice}
            onValueChange={setVoice}
            variant="segmented"
          >
            <TabsList aria-label="Compare writing styles">
              {voices.map(([name]) => (
                <TabsTrigger key={name} value={name}>
                  {name}
                </TabsTrigger>
              ))}
            </TabsList>
            <div className="voice-body">
              <div className="thought">
                <NotebookPen size={16} aria-hidden /> Writing preference
              </div>
              <p className="hand">{activeVoice[1]}</p>
              <div className="thought">
                <Reply size={16} aria-hidden /> Reply to Devon
              </div>
              <StreamedText
                text={activeVoice[2]}
                triggerKey={activeVoice[0]}
                className="voice-reply"
              />
            </div>
          </Tabs>
        </Card>
      </section>
    </>
  );
}
