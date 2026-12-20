import * as React from "react";

const STATIC_COVERS: Record<string, { src: string; alt: string }> = {
  "50-twitter-reply-examples": { src: "/blog/examples.webp", alt: "A collection of glass conversation bubbles" },
  "best-ai-twitter-reply-generators": { src: "/blog/tools.webp", alt: "A glass speech bubble, pen nib, and dial representing reply tools" },
  "onereply-vs-chatgpt-twitter-replies": { src: "/blog/comparison.webp", alt: "Glass conversation symbols balanced on scales" },
  "reply-guy-strategy-without-spam": { src: "/blog/reply-strategy.webp", alt: "Glass conversation bubbles representing a thoughtful contribution" },
  "chatgpt-prompts-for-twitter-replies": { src: "/blog/prompts.webp", alt: "A glass keyboard key representing a writing prompt" },
  "ai-reply-assistants-vs-bots": { src: "/blog/assistants.webp", alt: "Glass forms representing manual assistance and automation" },
  "why-x-replies-get-zero-impressions": { src: "/blog/visibility.webp", alt: "A glass magnifying lens examining a conversation" },
  "grow-on-x-by-replying": {
    src: "/blog/conversations.webp",
    alt: "Illustration of thoughtful reply threads on X",
  },
  "make-ai-twitter-replies-sound-human": {
    src: "/blog/writing.webp",
    alt: "Illustration of editing an AI draft into a natural human reply",
  },
  "15-minute-x-engagement-routine": {
    src: "/blog/routine.webp",
    alt: "Illustration of a focused 15-minute daily X engagement routine",
  },
};

const THEMED_COVERS: Record<
  string,
  { dark: string; light: string; alt: string }
> = {
  "how-to-use-onereply": {
    dark: "/blog/screens/dark/screenshot-2-workflow.png",
    light: "/blog/screens/light/screenshot-2-workflow.png",
    alt: "OneReply Chrome side panel workflow: read post context, shape your angle, and insert into the X reply box",
  },
  "complete-guide-to-onereply": {
    dark: "/blog/screens/dark/screenshot-1-hero.png",
    light: "/blog/screens/light/screenshot-1-hero.png",
    alt: "OneReply Chrome side panel open beside an X post showing context detection, draft canvas, and refinement chips",
  },
};

export function BlogCover({
  slug,
  alt,
  decorative = false,
  priority = false,
}: {
  slug: string;
  alt?: string;
  decorative?: boolean;
  priority?: boolean;
}) {
  const themed = THEMED_COVERS[slug];

  if (themed) {
    const label = decorative ? "" : (alt ?? themed.alt);
    return (
      <div className="blog-cover-frame" aria-hidden={decorative || undefined}>
        <div className="blog-cover blog-cover-screen">
          <img
            src={themed.dark}
            alt={label}
            width="1280"
            height="800"
            loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"}
            className="!block [html.light_&]:!hidden"
          />
          <img
            src={themed.light}
            alt={label}
            width="1280"
            height="800"
            loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"}
            className="!hidden [html.light_&]:!block"
          />
        </div>
      </div>
    );
  }

  const cover = STATIC_COVERS[slug] ?? STATIC_COVERS["grow-on-x-by-replying"];
  const label = decorative ? "" : (alt ?? cover.alt);

  return (
    <div className="blog-cover-frame" aria-hidden={decorative || undefined}>
      <div className="blog-cover">
        <img
          src={cover.src}
          alt={label}
          width="1400"
          height="788"
          loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"}
        />
      </div>
    </div>
  );
}
