import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";

export const metadata: Metadata = {
  title: "OneReply — Your thoughts. Your voice. Better replies on X.",
  description:
    "An AI-powered reply partner for X (Twitter) that hooks into specific context, preserves your authentic voice, and purges corporate AI tropes.",
  openGraph: {
    title: "OneReply — Thoughtful X Reply Assistant",
    description: "Write specific, human-sounding replies on X without generic praise.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClerkProvider
      publishableKey={
        process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ||
        "pk_test_Y2xlcmsub25lcmVwbHkuYXBwJA=="
      }
    >
      <html lang="en" className="dark">
        <head>
          <link rel="preconnect" href="https://fonts.googleapis.com" />
          <link
            rel="preconnect"
            href="https://fonts.gstatic.com"
            crossOrigin="anonymous"
          />
          <link
            href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap"
            rel="stylesheet"
          />
        </head>
        <body className="min-h-screen antialiased selection:bg-purple-500/20 selection:text-purple-300">
          {children}
        </body>
      </html>
    </ClerkProvider>
  );
}
