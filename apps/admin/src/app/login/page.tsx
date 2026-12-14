"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, User, ArrowRight, Eye, EyeOff } from "lucide-react";
import { loginAdmin } from "@/lib/api";
import { OneReplyMark } from "@/components/OneReplyMark";
import { BeveledIconTile, CraftFrame, TactileButton } from "@/components/craft";

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await loginAdmin(username.trim(), password);
      router.replace("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-craft-dots flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <CraftFrame innerClassName="p-7 shadow-[var(--card-shadow)]">
          <div className="mb-6 flex items-center gap-3">
            <BeveledIconTile size="lg" tone="neutral">
              <OneReplyMark size={20} />
            </BeveledIconTile>
            <div>
              <h1 className="text-lg font-semibold tracking-[-0.025em] text-[var(--fg)]">
                OneReply Admin
              </h1>
              <p className="text-xs text-[var(--fg-muted)]">
                Internal operations &amp; entitlement studio
              </p>
            </div>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3 py-2 text-xs font-medium text-[var(--danger)]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--fg-soft)]">
                Username
              </label>
              <div className="relative">
                <User
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-faint)]"
                  strokeWidth={1.75}
                />
                <input
                  type="text"
                  required
                  autoFocus
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin"
                  className="w-full rounded-xl border border-[var(--border-1)] bg-[var(--pill-bg)] py-2 pl-9 pr-3 text-sm text-[var(--fg)] placeholder-[var(--fg-faint)] transition-colors focus:border-[var(--border-2)] focus:bg-[var(--surface)] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--fg-soft)]">
                Password
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-faint)]"
                  strokeWidth={1.75}
                />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-xl border border-[var(--border-1)] bg-[var(--pill-bg)] py-2 pl-9 pr-9 text-sm text-[var(--fg)] placeholder-[var(--fg-faint)] transition-colors focus:border-[var(--border-2)] focus:bg-[var(--surface)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--fg-faint)] hover:text-[var(--fg-soft)]"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" strokeWidth={1.75} />
                  ) : (
                    <Eye className="h-4 w-4" strokeWidth={1.75} />
                  )}
                </button>
              </div>
            </div>

            <TactileButton type="submit" disabled={loading} className="w-full py-2.5 text-sm">
              {loading ? "Signing in..." : "Sign in to Console"}
              {!loading && <ArrowRight className="h-4 w-4" strokeWidth={1.75} />}
            </TactileButton>
          </form>
        </CraftFrame>
      </div>
    </div>
  );
}
