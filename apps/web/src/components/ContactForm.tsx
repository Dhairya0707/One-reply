"use client";

import { useState } from "react";
import { IconChevronDown } from "@tabler/icons-react";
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

export function ContactForm({ supportEmail }: { supportEmail?: string }) {
  const [topic, setTopic] = useState<string>(TOPICS[0]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!email.trim() || !message.trim()) return;
    setSubmitted(true);
  }

  if (submitted) {
    return (
      <div
        role="status"
        className="craft-frame frame-master"
      >
        <div className="craft-inner p-6 space-y-3">
          <h2 className="text-base font-semibold text-[var(--fg)]">Message received</h2>
          <p className="text-sm text-[var(--muted-strong)]">
            Thanks{name.trim() ? `, ${name.trim()}` : ""}. Your {topic.toLowerCase()} note has been recorded for review. We’ll follow up at <span className="font-medium text-[var(--fg)]">{email.trim()}</span>.
          </p>
          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={() => {
              setSubmitted(false);
              setMessage("");
            }}
          >
            Send another message
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="craft-frame frame-master"
    >
      <div className="craft-inner p-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-[var(--fg)]">Name</span>
            <Input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              inputClassName="border-[var(--border)] shadow-none"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-[var(--fg)]">
              Email <span className="text-[var(--accent)]">*</span>
            </span>
            <Input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              inputClassName="border-[var(--border)] shadow-none"
            />
          </label>
        </div>

        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-[var(--fg)]">Topic</span>
          <div className="relative">
            <select
              data-surface="field"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full appearance-none rounded-[var(--primitive-radius-control)] border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 pr-9 text-sm text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
            >
              {TOPICS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <IconChevronDown
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]"
            />
          </div>
        </label>

        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-[var(--fg)]">
            Message <span className="text-[var(--accent)]">*</span>
          </span>
          <Textarea
            required
            rows={5}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe your question, issue, or feedback. Do not include passwords, API keys, or card details."
            textareaClassName="border-[var(--border)] shadow-none"
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <Button type="submit" variant="default" size="md">
            Send message
          </Button>
          {supportEmail && (
            <a
              href={`mailto:${supportEmail}?subject=${encodeURIComponent(`[OneReply] ${topic}`)}`}
              className="text-sm text-[var(--muted-foreground)] hover:text-[var(--accent)] underline"
            >
              Or email {supportEmail}
            </a>
          )}
        </div>
      </div>
    </form>
  );
}
