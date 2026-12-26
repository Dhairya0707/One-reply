"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { IconBrandChrome } from "@tabler/icons-react";
import { CHROME_WEB_STORE_URL } from "@/lib/chrome-store";
import { OneReplyMark } from "@/components/OneReplyMark";
import "@/app/daylight.css";

export default function OnboardingPage() {
  const [extensionDetected, setExtensionDetected] = React.useState(false);

  React.useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (
        event.data?.type === "ONEREPLY_EXTENSION_READY" ||
        event.data?.type === "ONEREPLY_AUTH_SYNC_ACK"
      ) {
        setExtensionDetected(true);
      }
    }
    window.addEventListener("message", handleMessage);
    window.postMessage({ type: "CHECK_ONEREPLY_EXTENSION" }, "*");
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  return (
    <div className="daylight min-h-screen flex flex-col bg-white">
      <header className="border-b border-[#eaf0f5]">
        <div className="mx-auto flex h-20 w-[min(92%,920px)] items-center justify-between">
          <Link href="/" className="wordmark">
            <OneReplyMark size={24} />
            OneReply
          </Link>
          <Link
            href="/dashboard"
            className="text-[14px] font-medium text-[#465d70] transition-colors hover:text-[#112739]"
          >
            Skip to dashboard
          </Link>
        </div>
      </header>

      <main className="mx-auto w-[min(92%,720px)] flex-1 py-12 sm:py-16">
        <header className="pb-8 border-b border-[#dce5ec]">
          <h1 className="!text-[34px] sm:!text-[44px] !leading-[1.08] text-[#112739]">
            Set up OneReply in <em>3 steps</em>
          </h1>
          <p className="mt-3 text-[16.5px] leading-relaxed text-[#465d70]">
            Connect the Chrome side panel to your account so your Voice Studio profile, reply defaults, and daily usage stay in sync.
          </p>
        </header>

        <ol className="mt-8 space-y-4">
          <li className="subpage-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="inline-flex size-7 items-center justify-center rounded-full bg-[#e8f3fd] font-mono text-[13px] font-semibold text-[#1657a5]">
                  1
                </span>
                <h2 className="!text-[19px] !leading-snug !tracking-[-0.025em] text-[#112739]">
                  Install the Chrome extension
                </h2>
              </div>
              {extensionDetected ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ecfdf5] border border-[#a7f3d0] px-3 py-1 text-[12.5px] font-semibold text-[#0f766e]">
                  <CheckCircle2 className="size-3.5" aria-hidden />
                  Detected
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full bg-[#f3f7fb] border border-[#dce5ec] px-3 py-1 text-[12.5px] font-medium text-[#465d70]">
                  Desktop Chrome
                </span>
              )}
            </div>
            <p className="text-[15px] leading-relaxed text-[#465d70]">
              Pin OneReply to your Chrome toolbar so you can open the side panel beside any post on x.com or use the inline tools inside the reply composer.
            </p>
            <div>
              <a
                href={CHROME_WEB_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="paper-btn compact"
              >
                <IconBrandChrome size={18} aria-hidden />
                <span>Add to Chrome</span>
              </a>
            </div>
          </li>

          <li className="subpage-card space-y-3">
            <div className="flex items-center gap-3">
              <span className="inline-flex size-7 items-center justify-center rounded-full bg-[#e8f3fd] font-mono text-[13px] font-semibold text-[#1657a5]">
                2
              </span>
              <h2 className="!text-[19px] !leading-snug !tracking-[-0.025em] text-[#112739]">
                Pair your account from the dashboard
              </h2>
            </div>
            <p className="text-[15px] leading-relaxed text-[#465d70]">
              Open your Dashboard once after installing. It pairs your active browser extension automatically so your daily limit and settings sync right away.
            </p>
          </li>

          <li className="subpage-card space-y-4">
            <div className="flex items-center gap-3">
              <span className="inline-flex size-7 items-center justify-center rounded-full bg-[#e8f3fd] font-mono text-[13px] font-semibold text-[#1657a5]">
                3
              </span>
              <h2 className="!text-[19px] !leading-snug !tracking-[-0.025em] text-[#112739]">
                Build your Voice Studio profile (optional)
              </h2>
            </div>
            <p className="text-[15px] leading-relaxed text-[#465d70]">
              Included on Free and Creator. Scan a set of your own posts and replies from the side panel, or edit your writing notes anytime in the Dashboard.
            </p>
            <div>
              <Link href="/dashboard" className="ink-btn">
                <span>Continue to dashboard</span>
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          </li>
        </ol>
      </main>
    </div>
  );
}
