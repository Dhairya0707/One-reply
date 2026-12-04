"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { SignedIn, SignedOut, SignInButton, UserButton, useAuth } from "@clerk/nextjs";
import { ArrowLeft } from "lucide-react";
import { OneReplyMark } from "@/components/OneReplyMark";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Badge } from "@/components/wensity/badge";
import { Button } from "@/components/wensity/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/wensity/card";
import { adminFetch } from "@/lib/admin-api";

const NAV_ITEMS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/observability", label: "Observability" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/plans", label: "Plans" },
  { href: "/admin/billing", label: "Billing" },
  { href: "/admin/audit", label: "Audit Log" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const [authorized, setAuthorized] = useState<boolean | null>(null);

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      setAuthorized(false);
      return;
    }
    let cancelled = false;
    adminFetch<{ userId: string; role: string }>("/api/admin/me", getToken)
      .then(() => {
        if (!cancelled) setAuthorized(true);
      })
      .catch(() => {
        if (!cancelled) {
          setAuthorized(false);
          router.replace("/dashboard");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isLoaded, isSignedIn, getToken, router]);

  if (isLoaded && isSignedIn && authorized === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg)] text-sm text-[var(--muted-foreground)]">
        Verifying admin access...
      </div>
    );
  }

  if (isLoaded && isSignedIn && authorized === false) {
    return null;
  }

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
              {authorized && (
                <Badge variant="brand" size="sm">
                  Owner
                </Badge>
              )}
            </Link>
            {authorized && (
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
            )}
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
