"use client";

import * as React from "react";
import { SignIn } from "@clerk/nextjs";
import {
  DaylightAuthShell,
  daylightClerkAppearance,
} from "@/components/DaylightAuthShell";

export default function SignInPage() {
  return (
    <DaylightAuthShell
      headline="Reply on X in"
      accentWord="your own words."
      subtitle="Sign in to sync your Chrome side panel, reply defaults, and personal Voice Studio profile."
    >
      <SignIn
        routing="path"
        path="/sign-in"
        signUpUrl="/sign-up"
        forceRedirectUrl="/dashboard"
        appearance={daylightClerkAppearance}
      />
    </DaylightAuthShell>
  );
}
