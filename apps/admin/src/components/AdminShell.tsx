"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Layers,
  Activity,
  CreditCard,
  ScrollText,
  LogOut,
  Search,
  Menu,
  X,
  Sun,
  Moon,
} from "lucide-react";
import {
  AdminSessionUser,
  clearStoredSession,
  getAdminMe,
  getStoredToken,
  getStoredUser,
} from "@/lib/api";
import { OneReplyMark } from "@/components/OneReplyMark";
import { BeveledIconTile, Keycap } from "@/components/craft";
import { useTheme } from "@/components/ThemeProvider";

const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/users", label: "Users", icon: Users },
  { href: "/plans", label: "Plans & Policies", icon: Layers },
  { href: "/observability", label: "Observability", icon: Activity },
  { href: "/billing", label: "Billing", icon: CreditCard },
  { href: "/audit", label: "Audit Log", icon: ScrollText },
];

export function AdminShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const searchRef = useRef<HTMLInputElement>(null);

  const [user, setUser] = useState<AdminSessionUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [quickSearch, setQuickSearch] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    const cached = getStoredUser();
    if (cached) setUser(cached);

    getAdminMe()
      .then((me) => {
        setUser(me);
        setChecking(false);
      })
      .catch(() => {
        clearStoredSession();
        router.replace("/login");
      });
  }, [router]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleSignOut = () => {
    clearStoredSession();
    router.replace("/login");
  };

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = quickSearch.trim();
    if (!q) return;
    router.push(`/users?q=${encodeURIComponent(q)}`);
    setMobileOpen(false);
  };

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center text-xs tracking-wide text-[var(--fg-muted)]">
        Verifying admin session...
      </div>
    );
  }

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between border-r border-[var(--border-1)] bg-[var(--surface)]/85 px-3 py-4 backdrop-blur-xl">
      <div className="space-y-6">
        <Link href="/" className="flex items-center gap-2.5 px-2">
          <BeveledIconTile size="md" tone="neutral">
            <OneReplyMark size={16} />
          </BeveledIconTile>
          <div>
            <div className="text-sm font-semibold tracking-[-0.02em] text-[var(--fg)]">
              OneReply
            </div>
            <div className="text-[11px] font-medium text-[var(--fg-muted)]">
              Admin Studio
            </div>
          </div>
        </Link>

        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`group relative flex items-center gap-2.5 overflow-hidden rounded-xl border px-3 py-2 text-[13px] font-medium transition-all duration-150 ease-[var(--ease)] ${
                  active
                    ? "border-[var(--border-2)] bg-[var(--seg-active-bg)] text-[var(--fg)] shadow-[inset_0_1px_0_var(--hairline-soft)]"
                    : "border-transparent text-[var(--fg-muted)] hover:border-[var(--border-1)] hover:bg-[var(--pill-bg)] hover:text-[var(--fg)]"
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,var(--hairline),transparent)]"
                  />
                )}
                <Icon
                  className={`h-4 w-4 ${active ? "text-[var(--accent)]" : "text-[var(--fg-faint)] group-hover:text-[var(--fg-soft)]"}`}
                  strokeWidth={1.75}
                />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-[var(--border-1)] pt-3">
        <div className="rounded-xl border border-[var(--border-1)] bg-[var(--pill-bg)] px-3 py-2">
          <div className="truncate text-xs font-medium text-[var(--fg)]">
            {user?.username || user?.userId || "Admin"}
          </div>
          <div className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
            Role: {user?.role || "owner"}
          </div>
        </div>
        <button
          onClick={handleSignOut}
          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[var(--fg-muted)] transition-colors hover:bg-[var(--danger-bg)] hover:text-[var(--danger)]"
        >
          <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen text-[var(--fg)]">
      <aside className="hidden w-60 shrink-0 lg:block">{SidebarContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-50 w-64">{SidebarContent}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-1)] bg-[var(--surface)]/75 px-4 py-3 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="rounded-xl border border-[var(--border-1)] bg-[var(--pill-bg)] p-1.5 text-[var(--fg-soft)] hover:border-[var(--border-2)] lg:hidden"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <div>
              <h1 className="text-base font-semibold tracking-[-0.025em] text-[var(--fg)] sm:text-lg">
                {title}
              </h1>
              {subtitle && <p className="text-xs text-[var(--fg-muted)]">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <form onSubmit={handleQuickSearch} className="relative hidden sm:block">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--fg-faint)]" strokeWidth={1.75} />
              <input
                ref={searchRef}
                type="text"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder="Jump to user email or ID..."
                className="w-64 rounded-xl border border-[var(--border-1)] bg-[var(--pill-bg)] py-1.5 pl-8 pr-14 text-xs text-[var(--fg)] placeholder-[var(--fg-faint)] transition-colors focus:border-[var(--border-2)] focus:bg-[var(--surface)] focus:outline-none"
              />
              <div className="pointer-events-none absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
                <Keycap>⌘</Keycap>
                <Keycap>K</Keycap>
              </div>
            </form>

            <button
              onClick={toggleTheme}
              title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border-1)] bg-[var(--pill-bg)] text-[var(--fg-soft)] shadow-[inset_0_1px_0_var(--hairline-soft)] transition-all hover:border-[var(--border-2)] hover:bg-[var(--pill-bg-hover)] hover:text-[var(--fg)]"
              aria-label="Toggle color theme"
            >
              {theme === "dark" ? (
                <Sun className="h-3.5 w-3.5" strokeWidth={1.75} />
              ) : (
                <Moon className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
            </button>

            {actions}
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
