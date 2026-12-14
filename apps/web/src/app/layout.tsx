import type { Metadata } from "next";
import { getSiteUrl } from "@/lib/site-url";
import localFont from "next/font/local";
import { ClerkProvider } from "@clerk/nextjs";
import { AuroraShaderBackground } from "@/components/AuroraShaderBackground";
import { ThemeProvider } from "@/components/ThemeProvider";
import { UmamiTracker } from "@/components/UmamiTracker";
import "./globals.css";

const jetbrainsMono = localFont({
  src: [
    { path: "./fonts/jetbrains-mono-400.woff2", weight: "400" },
    { path: "./fonts/jetbrains-mono-500.woff2", weight: "500" },
    { path: "./fonts/jetbrains-mono-600.woff2", weight: "600" },
  ],
  variable: "--font-mono", display: "swap",
  preload: false,
});
const caveat = localFont({
  src: [
    { path: "./fonts/caveat-500.woff2", weight: "500" },
    { path: "./fonts/caveat-600.woff2", weight: "600" },
  ],
  variable: "--font-handwriting", display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
    apple: "/favicon.svg",
  },
  title: "OneReply: Your thoughts. Your voice. Better replies on X.",
  description:
    "Write specific, human-sounding replies on X from a Chrome Side Panel that reads thread context and matches your voice.",
  openGraph: {
    title: "OneReply: Your thoughts. Your voice. Better replies on X.",
    description:
      "Write specific, human-sounding replies on X from a Chrome Side Panel that reads thread context and matches your voice.",
    type: "website",
    url: "/",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "OneReply: your thoughts, your voice, better replies on X",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "OneReply: Your thoughts. Your voice. Better replies on X.",
    description:
      "Draft thoughtful replies in your voice from the Chrome side panel.",
    images: [{ url: "/og-image.png", alt: "OneReply: your thoughts, your voice, better replies on X" }],
  },
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('onereply-theme');
    var root = document.documentElement;
    if (saved === 'light') {
      root.classList.remove('dark');
      root.classList.add('light');
    } else {
      root.classList.remove('light');
      root.classList.add('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClerkProvider
      publishableKey={process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY}
      waitlistUrl="/waitlist"
    >
      <html
        lang="en"
        className={`dark ${jetbrainsMono.variable} ${caveat.variable}`}
        suppressHydrationWarning
      >
        <head>
          <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
          <link rel="preconnect" href="https://api.fontshare.com" />
          <link
            href="https://api.fontshare.com/v2/css?f[]=satoshi@400,500,700&f[]=cabinet-grotesk@600,700,800&display=swap"
            rel="stylesheet"
          />
        </head>
        <body className="min-h-screen bg-[var(--bg)] text-[var(--fg)] font-sans antialiased selection:bg-indigo-200 selection:text-indigo-950 relative overflow-x-clip">
          <ThemeProvider>
            <AuroraShaderBackground />
            <UmamiTracker />
            {children}
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
