"use client";
import { FormEvent, useState } from "react";

export function ContactForm() {
  const [sent, setSent] = useState(false);
  const supportEmail = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "";
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const subject = encodeURIComponent(`OneReply contact: ${String(data.get("subject") || "Question")}`);
    const body = encodeURIComponent(`From: ${String(data.get("email") || "")}\n\n${String(data.get("message") || "")}`);
    if (!supportEmail) return;
    window.location.href = `mailto:${supportEmail}?subject=${subject}&body=${body}`;
    setSent(true);
  }
  return <form onSubmit={submit} className="mt-6 space-y-4">
    <label className="block text-sm">Your email<input required type="email" name="email" className="mt-1.5 block w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-3 text-[var(--fg)]" /></label>
    <label className="block text-sm">Subject<input required name="subject" className="mt-1.5 block w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-3 text-[var(--fg)]" /></label>
    <label className="block text-sm">Message<textarea required name="message" rows={6} className="mt-1.5 block w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-3 text-[var(--fg)]" /></label>
    <button disabled={!supportEmail} className="rounded-full bg-[var(--accent)] px-5 py-3 font-medium text-white disabled:cursor-not-allowed disabled:opacity-50" type="submit">Continue in email app</button>
    {sent && <p role="status" className="text-sm text-[var(--muted-foreground)]">Your email app should open with the message. Send it there to contact support.</p>}
    <p className="text-xs text-[var(--muted-foreground)]">This form prepares an email in your email app. You must send it there; OneReply does not submit or store this message. {!supportEmail && <strong>TODO: set NEXT_PUBLIC_SUPPORT_EMAIL after the domain and mailbox are confirmed.</strong>} There is no server-side contact form or spam protection yet.</p>
  </form>;
}
