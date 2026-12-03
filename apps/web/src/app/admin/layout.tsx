"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignedIn, SignedOut, SignInButton, UserButton } from "@clerk/nextjs";
import { ArrowLeft } from "lucide-react";
import { OneReplyMark } from "@/components/OneReplyMark";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Badge } from "@/components/wensity/badge";
import { Button } from "@/components/wensity/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/wensity/card";

const NAV_ITEMS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/audit", label: "Audit Log" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="relative z-10 min-h-screen flex flex-col bg-[var(--bg)] text-[var(--fg)]">
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg)]/85 backdrop-blur-md">
        <div className="mx-auto max-w-[1160px] h-16 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--muted-foreground)] hover:text-[var(--fg)] transition-colors"
            >
              <ArrowLeft className="size-3.5" />
              <span className="hidden sm:inline">Dashboard</span>
            </Link>
            <span className="text-[var(--faint)]">/</span>
            <Link href="/admin" className="flex items-center gap-2 min-w-0">
              <OneReplyMark size={17} className="text-[var(--fg)]" />
              <span className="font-display text-[15px] font-bold tracking-[-0.02em] truncate">
                Admin Console
              </span>
              <Badge variant="brand" size="sm">
                Owner
              </Badge>
            </Link>
            <nav className="ml-4 hidden sm:flex items-center gap-1">
              {NAV_ITEMS.map((item) => {
                const active =
                  item.href === "/admin" ? pathname === "/admin" : pathname?.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`rounded-full px-3 py-1 text-[13px] font-medium transition-colors ${
                      active
                        ? "bg-[var(--seg-active-bg)] text-[var(--fg)] border border-[var(--seg-active-border)]"
                        : "text-[var(--muted-foreground)] hover:text-[var(--fg)] hover:bg-[var(--pill-bg-hover)]"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <SignedIn>
              <UserButton
                afterSignOutUrl="/"
                appearance={{
                  elements: {
                    avatarBox: "w-8 h-8 rounded-full border border-[var(--border-strong)]",
                  },
                }}
              />
            </SignedIn>
            <SignedOut>
              <SignInButton mode="modal">
                <Button variant="default" size="sm">
                  Sign in
                </Button>
              </SignInButton>
            </SignedOut>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-[1160px] px-4 sm:px-6 py-8 sm:py-10">
        <SignedIn>{children}</SignedIn>
        <SignedOut>
          <Card className="mx-auto max-w-md mt-8">
            <CardHeader>
              <CardTitle>Owner Sign-In Required</CardTitle>
              <CardDescription>
                Sign in with your authorized Clerk owner account to access OneReply Admin.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <SignInButton mode="modal">
                <Button variant="default" className="w-full">
                  Sign in
                </Button>
              </SignInButton>
            </CardContent>
          </Card>
        </SignedOut>
      </main>
    </div>
  );
}
