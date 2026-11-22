import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { AuroraShaderBackground } from "@/components/AuroraShaderBackground";
import "./globals.css";

export const metadata: Metadata = {
  title: "OneReply: Your thoughts. Your voice. Better replies on X.",
  description:
    "An anti-slop reply partner for X (Twitter) that hooks into thread context, preserves your authentic voice, and purges corporate AI tropes.",
  openGraph: {
    title: "OneReply: Thoughtful X Reply Assistant",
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
          <link rel="preconnect" href="https://api.fontshare.com" />
          <link
            href="https://api.fontshare.com/v2/css?f[]=satoshi@400,500,700&f[]=cabinet-grotesk@600,700,800&display=swap"
            rel="stylesheet"
          />
          <link rel="preconnect" href="https://fonts.googleapis.com" />
          <link
            rel="preconnect"
            href="https://fonts.gstatic.com"
            crossOrigin="anonymous"
          />
          <link
            href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&display=swap"
            rel="stylesheet"
          />
        </head>
        <body className="min-h-screen bg-[var(--bg)] text-[var(--fg)] font-sans antialiased selection:bg-indigo-500/20 selection:text-indigo-300 relative overflow-x-hidden">
          <AuroraShaderBackground />
          {children}
        </body>
      </html>
    </ClerkProvider>
  );
}
