"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { SignedIn, SignedOut, SignInButton, UserButton, useAuth } from "@clerk/nextjs";
import {
  Activity,
  ArrowLeft,
  CreditCard,
  FileText,
  Layers,
  LayoutDashboard,
  Menu,
  Users,
  X,
} from "lucide-react";
import { OneReplyMark } from "@/components/OneReplyMark";
import { adminFetch } from "@/lib/admin-api";
import "./admin.css";

const NAV_ITEMS = [
  { href: "/admin", label: "Overview", Icon: LayoutDashboard },
  { href: "/admin/observability", label: "Observability", Icon: Activity },
  { href: "/admin/users", label: "Users", Icon: Users },
  { href: "/admin/plans", label: "Plans & limits", Icon: Layers },
  { href: "/admin/billing", label: "Billing & webhooks", Icon: CreditCard },
  { href: "/admin/audit", label: "Audit log", Icon: FileText },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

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

  useEffect(() => {
    setMobileNavOpen(false);
  }, [pathname]);

  if (isLoaded && isSignedIn && authorized === null) {
    return (
      <div className="adm-shell" style={{ display: "block" }}>
        <div className="adm-gate">
          <div className="adm-gate-card" style={{ alignItems: "center", textAlign: "center" }}>
            <OneReplyMark size={24} />
            <p>Verifying admin access...</p>
          </div>
        </div>
      </div>
    );
  }

  if (isLoaded && isSignedIn && authorized === false) {
    return null;
  }

  const railContent = (
    <>
      <div className="adm-brand-row">
        <Link href="/admin" className="adm-wordmark">
          <OneReplyMark size={20} />
          <span>OneReply</span>
        </Link>
        <span className="adm-owner-chip">Admin</span>
      </div>

      <div>
        <div className="adm-nav-label">Console</div>
        <nav className="adm-nav" aria-label="Admin navigation">
          {NAV_ITEMS.map(({ href, label, Icon }) => {
            const active = href === "/admin" ? pathname === "/admin" : Boolean(pathname?.startsWith(href));
            return (
              <Link
                key={href}
                href={href}
                className="adm-nav-link"
                aria-current={active ? "page" : undefined}
              >
                <Icon size={16} strokeWidth={1.9} />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="adm-rail-foot">
        <Link href="/dashboard" className="adm-rail-back">
          <ArrowLeft size={14} />
          <span>User dashboard</span>
        </Link>
        <div className="adm-rail-meta">
          <UserButton
            afterSignOutUrl="/"
            appearance={{
              elements: {
                avatarBox: "w-7 h-7 rounded-full border border-[#dce5ec]",
              },
            }}
          />
          <Link href="/" className="adm-rail-back" style={{ padding: "4px 6px", fontSize: 12.5 }}>
            Landing page
          </Link>
        </div>
      </div>
    </>
  );

  return (
    <>
      <SignedOut>
        <div className="adm-shell" style={{ display: "block" }}>
          <div className="adm-gate">
            <div className="adm-gate-card">
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <Link href="/" className="adm-wordmark">
                  <OneReplyMark size={22} />
                  <span>OneReply</span>
                </Link>
                <span className="adm-owner-chip">Admin</span>
              </div>
              <h1>Owner sign-in required</h1>
              <p>
                Sign in with your authorized Clerk owner account to access OneReply operations,
                plan policies, billing webhooks, and user controls.
              </p>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <SignInButton mode="modal">
                  <button type="button" className="adm-btn primary">
                    Sign in
                  </button>
                </SignInButton>
                <Link href="/" className="adm-btn secondary">
                  Back to home
                </Link>
              </div>
            </div>
          </div>
        </div>
      </SignedOut>

      <SignedIn>
        <div className="adm-shell">
          <aside className="adm-rail">{railContent}</aside>

          <div className="adm-main-wrap">
            <header className="adm-mobile-bar">
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <button
                  type="button"
                  className="adm-btn ghost sm"
                  aria-label="Open admin menu"
                  onClick={() => setMobileNavOpen(true)}
                  style={{ padding: "0 8px" }}
                >
                  <Menu size={18} />
                </button>
                <Link href="/admin" className="adm-wordmark">
                  <OneReplyMark size={19} />
                  <span>OneReply</span>
                </Link>
                <span className="adm-owner-chip">Admin</span>
              </div>
              <UserButton
                afterSignOutUrl="/"
                appearance={{
                  elements: {
                    avatarBox: "w-7 h-7 rounded-full border border-[#dce5ec]",
                  },
                }}
              />
            </header>

            <main className="adm-main">{children}</main>
          </div>
        </div>

        {mobileNavOpen ? (
          <div
            className="adm-drawer-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="Admin menu"
            onClick={() => setMobileNavOpen(false)}
          >
            <div className="adm-drawer" onClick={(e) => e.stopPropagation()}>
              <div className="adm-drawer-head">
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <OneReplyMark size={19} />
                  <span className="adm-wordmark">OneReply</span>
                </div>
                <button
                  type="button"
                  className="adm-drawer-close"
                  aria-label="Close menu"
                  onClick={() => setMobileNavOpen(false)}
                >
                  <X size={16} />
                </button>
              </div>
              {railContent}
            </div>
          </div>
        ) : null}
      </SignedIn>
    </>
  );
}
