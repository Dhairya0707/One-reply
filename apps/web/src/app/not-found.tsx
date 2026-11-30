import * as React from "react";
import Link from "next/link";
import { Compass } from "lucide-react";
import { OneReplyMark } from "@/components/OneReplyMark";
import { Button } from "@/components/wensity/button";
import { EmptyState } from "@/components/wensity/empty-state";

export default function NotFound() {
  return (
    <div className="relative z-10 min-h-screen flex flex-col items-center justify-center px-4 py-12">
      <div className="mb-8 flex items-center gap-2.5 text-[var(--fg)]">
        <OneReplyMark size={20} />
        <span className="font-display text-[16px] font-bold tracking-[-0.02em]">
          OneReply
        </span>
      </div>

      <div className="craft-frame frame-master w-full max-w-[460px]">
        <div className="craft-inner p-8">
          <EmptyState
            icon={<Compass className="size-6" />}
            title="Page not found"
            description="This page wandered off to draft a reply. Pip can help you find your way back."
            action={
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <Link href="/">
                  <Button variant="default" size="md">
                    Back to home
                  </Button>
                </Link>
                <Link href="/#demo">
                  <Button variant="secondary" size="md">
                    Try the demo
                  </Button>
                </Link>
                <Link href="/help" className="text-sm text-[var(--muted-foreground)] hover:text-[var(--fg)]">Get help</Link>
              </div>
            }
          />
        </div>
      </div>
    </div>
  );
}
