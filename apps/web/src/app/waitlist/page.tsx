"use client";

import * as React from "react";
import { Waitlist } from "@clerk/nextjs";
import {
  DaylightAuthShell,
  daylightClerkAppearance,
} from "@/components/DaylightAuthShell";

export default function WaitlistPage() {
  return (
    <DaylightAuthShell
      headline="Join the"
      accentWord="waitlist."
      subtitle="Leave your email to hear about upcoming releases, higher-volume plans, and early feature access."
    >
      <Waitlist
        signInUrl="/sign-in"
        afterJoinWaitlistUrl="/"
        appearance={daylightClerkAppearance}
      />
    </DaylightAuthShell>
  );
}
