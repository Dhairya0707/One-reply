"use client";

import { useState } from "react";
import { Button } from "@/components/wensity/button";
import { Input } from "@/components/wensity/input";
import { Textarea } from "@/components/wensity/text-area";

const TOPICS = [
  "Support & bug report",
  "Billing & refunds",
  "Privacy & data",
  "Security",
  "General inquiry",
] as const;

const DEFAULT_SUPPORT_EMAIL = "support@onereply.site";

export function ContactForm({ supportEmail }: { supportEmail?: string }) {
  const targetEmail = supportEmail?.trim() || DEFAULT_SUPPORT_EMAIL;
  const [topic, setTopic] = useState<string>(TOPICS[0]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [copied, setCopied] = useState(false);

  function buildMailtoHref() {
    const subject = `[OneReply] ${topic}`;
    const bodyLines = [
      name.trim() ? `Name: ${name.trim()}` : null,
      email.trim() ? `Reply-to: ${email.trim()}` : null,
      `Topic: ${topic}`,
      "",
      message.trim(),
    ].filter((line): line is string => line !== null);

    return `mailto:${targetEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyLines.join("\n"))}`;
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!email.trim() || !message.trim()) return;
    window.location.href = buildMailtoHref();
    setSubmitted(true);
  }

  async function handleCopyEmail() {
    try {
      await navigator.clipboard.writeText(targetEmail);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* Clipboard unavailable in restricted context. */
    }
  }

  if (submitted) {
    return (
      <div role="status" className="subpage-card-tinted space-y-3">
        <h2 className="text-[18px] font-semibold text-[#112739]">
          Ready in your email app
        </h2>
        <p className="text-[15px] text-[#465d70]">
          Thanks{name.trim() ? `, ${name.trim()}` : ""}. We opened a pre-filled{" "}
          {topic.toLowerCase()} email to{" "}
          <a href={`mailto:${targetEmail}`} className="font-medium text-[#112739]">
            {targetEmail}
          </a>
          . If your email app did not open automatically, use the button below or email us directly.
        </p>
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <a href={buildMailtoHref()} className="ink-btn compact">
            Open email app
          </a>
          <Button
            type="button"
            className="paper-btn compact"
            onClick={handleCopyEmail}
          >
            {copied ? "Copied email" : `Copy ${targetEmail}`}
          </Button>
          <Button
            type="button"
            className="paper-btn compact"
            onClick={() => {
              setSubmitted(false);
            }}
          >
            Edit message
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="subpage-card space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5">
          <span className="text-[14px] font-medium text-[#112739]">
            Name (optional)
          </span>
          <Input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            inputClassName="border-[#cbd8e4] bg-white text-[#112739] placeholder:text-[#7e93a4] shadow-none"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-[14px] font-medium text-[#112739]">Email</span>
          <Input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            inputClassName="border-[#cbd8e4] bg-white text-[#112739] placeholder:text-[#7e93a4] shadow-none"
          />
        </label>
      </div>

      <label className="block space-y-1.5">
        <span className="text-[14px] font-medium text-[#112739]">Topic</span>
        <select
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          className="w-full rounded-[9px] border border-[#cbd8e4] bg-white px-3.5 py-2.5 text-[14.5px] text-[#112739] focus:border-[#1657a5] focus:outline-none"
        >
          {TOPICS.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </label>

      <label className="block space-y-1.5">
        <span className="text-[14px] font-medium text-[#112739]">Message</span>
        <Textarea
          required
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell us what happened, what page or post you were on, or how we can help."
          textareaClassName="border-[#cbd8e4] bg-white text-[#112739] placeholder:text-[#7e93a4] shadow-none"
        />
      </label>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <Button type="submit" className="ink-btn">
          Draft email to support
        </Button>
        <span className="text-[13.5px] text-[#465d70]">
          Direct email:{" "}
          <a href={`mailto:${targetEmail}`}>{targetEmail}</a>
        </span>
      </div>
    </form>
  );
}
