"use client";

import * as React from "react";
import { SignUp } from "@clerk/nextjs";
import {
  DaylightAuthShell,
  daylightClerkAppearance,
} from "@/components/DaylightAuthShell";

export default function SignUpPage() {
  return (
    <DaylightAuthShell
      headline="Start drafting in"
      accentWord="your voice."
      subtitle="Free accounts include 20 replies per UTC day, inline reply tools, and your personal Voice Studio profile."
    >
      <SignUp
        routing="path"
        path="/sign-up"
        signInUrl="/sign-in"
        forceRedirectUrl="/onboarding"
        appearance={daylightClerkAppearance}
      />
    </DaylightAuthShell>
  );
}
