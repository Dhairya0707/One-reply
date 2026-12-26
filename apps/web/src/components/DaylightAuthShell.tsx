"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Check, PenLine } from "lucide-react";
import { OneReplyMark } from "@/components/OneReplyMark";
import "@/app/daylight.css";

export const daylightClerkAppearance = {
  variables: {
    colorPrimary: "#122a3b",
    colorText: "#112739",
    colorTextSecondary: "#465d70",
    colorBackground: "#ffffff",
    colorInputBackground: "#ffffff",
    colorInputText: "#112739",
    colorNeutral: "#112739",
    borderRadius: "10px",
    fontFamily: "var(--font-sans)",
  },
  elements: {
    rootBox: "w-full max-w-[420px] mx-auto",
    cardBox:
      "w-full rounded-2xl border border-[#d6e3ee] bg-white shadow-[0_14px_36px_-18px_rgba(17,39,57,0.14)] overflow-hidden",
    card: "w-full bg-white shadow-none border-0 px-7 pt-7 pb-6 gap-5",
    logoBox: "hidden",
    header: "text-left gap-1",
    headerTitle: "text-[22px] font-semibold tracking-[-0.03em] text-[#112739]",
    headerSubtitle: "text-[14px] text-[#465d70]",
    socialButtonsBlockButton:
      "h-11 rounded-[10px] border border-[#cbd8e4] bg-white text-[14px] font-medium text-[#112739] shadow-none hover:bg-[#f5f9fd] hover:border-[#b7cadb] transition-colors",
    socialButtonsBlockButtonText: "font-medium text-[#112739]",
    dividerLine: "bg-[#e3edf5]",
    dividerText: "text-[12.5px] text-[#6b8194]",
    formFieldLabel: "text-[13.5px] font-medium text-[#112739]",
    formFieldInput:
      "h-11 rounded-[10px] border border-[#cbd8e4] bg-white px-3.5 text-[14.5px] text-[#112739] shadow-none placeholder:text-[#7e93a4] focus:border-[#1657a5] focus:ring-2 focus:ring-[#1657a5]/15",
    formButtonPrimary:
      "h-11 rounded-[10px] bg-[#122a3b] text-[14.5px] font-semibold text-white shadow-none hover:bg-[#1c3a57] transition-colors",
    footer: "bg-[#f8fbff] border-t border-[#e6eff7]",
    footerAction: "py-4",
    footerActionText: "text-[13.5px] text-[#465d70]",
    footerActionLink: "text-[13.5px] font-semibold text-[#1657a5] hover:text-[#112739]",
    identityPreview: "rounded-[10px] border border-[#dce5ec] bg-[#f8fbff]",
    formResendCodeLink: "text-[#1657a5] hover:text-[#112739]",
  },
};

export function DaylightAuthShell({
  headline,
  accentWord,
  subtitle,
  children,
}: {
  headline: string;
  accentWord: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="daylight min-h-screen flex flex-col bg-white">
      <header className="border-b border-[#eaf0f5] bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-20 w-[min(92%,1120px)] items-center justify-between">
          <Link href="/" className="wordmark">
            <OneReplyMark size={24} />
            OneReply
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-[14px] font-medium text-[#465d70] transition-colors hover:bg-[#f3f8fd] hover:text-[#112739]"
          >
            <ArrowLeft className="size-4" aria-hidden />
            <span>Back to home</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-[min(92%,1080px)] flex-1 items-center py-10 sm:py-14">
        <div className="grid w-full items-center gap-10 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-14">
          {/* Left Daylight brand panel */}
          <section className="hidden lg:flex flex-col justify-between rounded-[24px] border border-[#d4e4f2] bg-[linear-gradient(180deg,#f8fbff_0%,#edf6ff_100%)] p-10 shadow-[inset_0_1px_0_rgba(255,255,255,0.92)]">
            <div>
              <h1 className="!text-[40px] !leading-[1.06] !tracking-[-0.055em] text-[#112739]">
                {headline} <em>{accentWord}</em>
              </h1>
              <p className="mt-4 max-w-[44ch] text-[16px] leading-relaxed text-[#465d70]">
                {subtitle}
              </p>

              {/* Compact OneReply thread signature */}
              <div className="mt-8 rounded-2xl border border-[#d4e3f0] bg-white p-5 shadow-[0_10px_28px_-16px_rgba(17,39,57,0.14)]">
                <div className="border-l-2 border-[#e5b13b] pl-3.5">
                  <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#465d70]">
                    <PenLine size={13} strokeWidth={2} aria-hidden />
                    Your rough take
                  </span>
                  <p className="mt-1 font-[family-name:var(--font-handwriting)] text-[21px] font-semibold leading-snug text-[#1f466e]">
                    “ask for the team name later”
                  </p>
                </div>

                <div className="mt-3.5 grid grid-cols-[14px_minmax(0,1fr)] gap-3">
                  <span className="mx-auto mt-0.5 h-full w-[2px] rounded-full bg-gradient-to-b from-[#2b74c7] to-[#a9ccf0]" />
                  <div className="rounded-xl border border-[#dce9f5] bg-[#f7fbff] px-4 py-3">
                    <p className="text-[14.5px] leading-relaxed text-[#112739]">
                      I’d ask for the team name when someone invites a teammate. It can wait until then.
                    </p>
                    <div className="mt-2.5 flex items-center justify-between border-t border-[#e3eef8] pt-2 text-[12px] text-[#465d70]">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#112739]">
                        <OneReplyMark size={14} />
                        Ready to edit
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#215187]">
                        Insert
                        <kbd className="rounded border border-[#cbdbe9] bg-white px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#112739]">
                          ⌘ ↵
                        </kbd>
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 border-t border-[#cfe0ef] pt-5 text-[13.5px] font-medium text-[#355066]">
              <li className="inline-flex items-center gap-1.5">
                <Check size={14} strokeWidth={2.4} className="text-[#1657a5]" aria-hidden />
                20 free replies daily
              </li>
              <li className="inline-flex items-center gap-1.5">
                <Check size={14} strokeWidth={2.4} className="text-[#1657a5]" aria-hidden />
                Personal Voice Studio
              </li>
              <li className="inline-flex items-center gap-1.5">
                <Check size={14} strokeWidth={2.4} className="text-[#1657a5]" aria-hidden />
                Never auto-posts
              </li>
            </ul>
          </section>

          {/* Right auth card column */}
          <div className="flex flex-col items-center">
            <div className="mb-6 text-center lg:hidden">
              <h1 className="!text-[32px] !leading-[1.08] text-[#112739]">
                {headline} <em>{accentWord}</em>
              </h1>
              <p className="mt-2 text-[15px] text-[#465d70]">{subtitle}</p>
            </div>
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
