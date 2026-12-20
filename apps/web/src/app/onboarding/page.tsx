"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Chrome, ArrowRight, Sparkles } from "lucide-react";
import { CHROME_WEB_STORE_URL } from "@/lib/chrome-store";
import { OneReplyMark } from "@/components/OneReplyMark";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/wensity/button";
import { Badge } from "@/components/wensity/badge";
import { Marker } from "@/components/wensity/marker";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/wensity/card";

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
    <div className="relative z-10 min-h-screen flex flex-col px-4 py-6 sm:px-6">
      <header className="mx-auto w-full max-w-[920px] flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-[var(--fg)]"
        >
          <OneReplyMark size={19} />
          <span className="font-display text-[16px] font-bold tracking-[-0.02em]">
            OneReply
          </span>
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/dashboard">
            <Button variant="ghost" size="sm">
              Skip to dashboard
            </Button>
          </Link>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-[720px] py-12 sm:py-16 space-y-8">
        <div>
          <h1 className="text-title text-[clamp(1.75rem,3.4vw,2.4rem)] text-[var(--fg)]">
            Set up OneReply in three steps
          </h1>
          <p className="text-body mt-2.5 text-[var(--muted-foreground)]">
            Connect the Chrome side panel to your account so your Voice Studio rules and reply quota sync automatically.
          </p>
        </div>

        <div className="space-y-4">
          {/* Step 1 */}
          <div className="craft-frame frame-card">
            <Card className="craft-inner border-0 bg-transparent shadow-none">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <Marker variant="numbered" number={1} tone="brand" size="md" />
                    <CardTitle className="text-[17px]">
                      Install the Chrome Side Panel extension
                    </CardTitle>
                  </div>
                  {extensionDetected ? (
                    <Badge variant="success" size="sm" leftIcon={<CheckCircle2 className="size-3.5" />}>
                      Detected
                    </Badge>
                  ) : (
                    <Badge variant="neutral" size="sm">
                      Chrome required
                    </Badge>
                  )}
                </div>
                <CardDescription className="pt-1.5 text-[14px] text-[var(--muted-foreground)]">
                  Pin OneReply to your Chrome toolbar so you can open it beside any X thread.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <a
                  href={CHROME_WEB_STORE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={<Chrome className="size-4" />}
                  >
                    Add to Chrome
                  </Button>
                </a>
              </CardContent>
            </Card>
          </div>

          {/* Step 2 */}
          <div className="craft-frame frame-card">
            <Card className="craft-inner border-0 bg-transparent shadow-none">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <Marker variant="numbered" number={2} tone="brand" size="md" />
                  <CardTitle className="text-[17px]">
                    Pair your account from the dashboard
                  </CardTitle>
                </div>
                <CardDescription className="pt-1.5 text-[14px] text-[var(--muted-foreground)]">
                  Opening your Control Plane pairs your active extension session automatically over Chrome messaging.
                </CardDescription>
              </CardHeader>
            </Card>
          </div>

          {/* Step 3 */}
          <div className="craft-frame frame-card">
            <Card className="craft-inner border-0 bg-transparent shadow-none">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <Marker variant="numbered" number={3} tone="brand" size="md" />
                  <CardTitle className="text-[17px]">
                    Add your Voice Studio rules
                  </CardTitle>
                </div>
                <CardDescription className="pt-1.5 text-[14px] text-[var(--muted-foreground)]">
                  Write a few plain Markdown preferences or paste sample replies so drafts sound like you from day one.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <Link href="/dashboard">
                  <Button
                    variant="default"
                    size="md"
                    leftIcon={<Sparkles className="size-4" />}
                    rightIcon={<ArrowRight className="size-4" />}
                    rightIconMotion="arrow"
                  >
                    Continue to Control Plane
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
