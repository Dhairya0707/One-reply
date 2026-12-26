"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { Info } from "lucide-react";
import { adminFetch } from "@/lib/admin-api";

interface PolicyRow {
  id: string;
  version: number;
  plan_key: "free" | "pro";
  public_name: string;
  generation_daily_limit: number;
  refine_daily_limit: number;
  voice_analysis_daily_limit: number;
  allow_voice_studio: number;
  allow_refinements: number;
  published_by: string;
  created_at: number;
}

interface DraftLimits {
  gen: string;
  ref: string;
  voice: string;
}

export default function AdminPlansPage() {
  const { getToken } = useAuth();
  const [policies, setPolicies] = useState<PolicyRow[]>([]);
  const [drafts, setDrafts] = useState<Record<"free" | "pro", DraftLimits>>({
    free: { gen: "20", ref: "100", voice: "5" },
    pro: { gen: "500", ref: "2500", voice: "25" },
  });
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busyPlan, setBusyPlan] = useState<"free" | "pro" | null>(null);

  const load = useCallback(() => {
    adminFetch<{ policies: PolicyRow[] }>("/api/admin/plans", getToken)
      .then((res) => {
        setPolicies(res.policies);
        const free = res.policies.find((p) => p.plan_key === "free");
        const pro = res.policies.find((p) => p.plan_key === "pro");
        setDrafts({
          free: {
            gen: String(free?.generation_daily_limit ?? 20),
            ref: String(free?.refine_daily_limit ?? 100),
            voice: String(free?.voice_analysis_daily_limit ?? 5),
          },
          pro: {
            gen: String(pro?.generation_daily_limit ?? 500),
            ref: String(pro?.refine_daily_limit ?? 2500),
            voice: String(pro?.voice_analysis_daily_limit ?? 25),
          },
        });
      })
      .catch((err) => setError(err.message));
  }, [getToken]);

  useEffect(() => {
    load();
  }, [load]);

  const currentFree = policies.find((p) => p.plan_key === "free");
  const currentPro = policies.find((p) => p.plan_key === "pro");

  const publish = async (plan: "free" | "pro") => {
    const draft = drafts[plan];
    const gen = Number(draft.gen);
    const ref = Number(draft.ref);
    const voice = Number(draft.voice);

    if (
      !Number.isFinite(gen) || gen < 0 ||
      !Number.isFinite(ref) || ref < 0 ||
      !Number.isFinite(voice) || voice < 0
    ) {
      setError("All daily limits must be non-negative numbers.");
      return;
    }

    setBusyPlan(plan);
    setError(null);
    setMessage(null);
    try {
      await adminFetch(`/api/admin/plans/${plan}/policies`, getToken, {
        method: "POST",
        body: JSON.stringify({
          generationDailyLimit: Math.floor(gen),
          refineDailyLimit: Math.floor(ref),
          voiceAnalysisDailyLimit: Math.floor(voice),
          allowVoiceStudio: true,
          allowRefinements: true,
          reason: `Updated ${plan === "pro" ? "Creator" : "Free"} default limits`,
        }),
      });
      setMessage(`Published new ${plan === "pro" ? "Creator" : "Free"} policy.`);
      load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to publish policy");
    } finally {
      setBusyPlan(null);
    }
  };

  const updateField = (plan: "free" | "pro", field: keyof DraftLimits, value: string) => {
    setDrafts((prev) => ({
      ...prev,
      [plan]: { ...prev[plan], [field]: value },
    }));
  };

  const planMeta = [
    {
      key: "free" as const,
      title: "Free",
      price: "$0/mo",
      note: "Text posts & thread context, Voice Studio, and inline composer tools.",
      row: currentFree,
      highlight: false,
    },
    {
      key: "pro" as const,
      title: "Creator",
      price: "$4.99/mo",
      note: "25× Free reply allowance plus image & screenshot context (video soon).",
      row: currentPro,
      highlight: true,
    },
  ];

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h1>Plans & default limits</h1>
          <p>
            Versioned daily allowances aligned with the landing page pricing (Free, Creator, Legend).
          </p>
        </div>
      </div>

      {error ? (
        <div className="adm-banner danger" role="alert">
          {error}
        </div>
      ) : null}
      {message ? (
        <div className="adm-banner good" role="status">
          {message}
        </div>
      ) : null}

      <div className="adm-banner sky">
        <Info size={16} style={{ flex: "none", marginTop: 2, color: "var(--adm-sky)" }} />
        <div>
          <strong>Launch alignment note:</strong> Image &amp; screenshot context is positioned as a{" "}
          <strong>Creator</strong> feature on the landing page, but API gating (
          <code>allow_media_context</code>) is still pending before public launch.
        </div>
      </div>

      <div className="adm-kpi-grid cols-3">
        {planMeta.map(({ key, title, price, note, row, highlight }) => (
          <div key={key} className={highlight ? "adm-panel sky" : "adm-panel"}>
            <div className="adm-panel-head">
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <h2>{title}</h2>
                  <span className={highlight ? "adm-pill sky" : "adm-pill"}>
                    v{row?.version ?? 1}
                  </span>
                </div>
                <p style={{ marginTop: 4 }}>{price} · {note}</p>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ fontSize: 12.5, fontWeight: 500, color: "var(--adm-slate)" }}>
                  Generations / day
                </span>
                <input
                  type="number"
                  min={0}
                  className="adm-input"
                  value={drafts[key].gen}
                  onChange={(e) => updateField(key, "gen", e.target.value)}
                />
              </label>

              <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ fontSize: 12.5, fontWeight: 500, color: "var(--adm-slate)" }}>
                  Refinements / day
                </span>
                <input
                  type="number"
                  min={0}
                  className="adm-input"
                  value={drafts[key].ref}
                  onChange={(e) => updateField(key, "ref", e.target.value)}
                />
              </label>

              <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ fontSize: 12.5, fontWeight: 500, color: "var(--adm-slate)" }}>
                  Voice analyses / day
                </span>
                <input
                  type="number"
                  min={0}
                  className="adm-input"
                  value={drafts[key].voice}
                  onChange={(e) => updateField(key, "voice", e.target.value)}
                />
              </label>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  paddingTop: 12,
                  borderTop: "1px solid var(--adm-rule)",
                }}
              >
                <button
                  type="button"
                  className={highlight ? "adm-btn primary sm" : "adm-btn secondary sm"}
                  disabled={busyPlan !== null}
                  onClick={() => void publish(key)}
                >
                  {busyPlan === key ? "Publishing..." : `Publish ${title} v${(row?.version ?? 1) + 1}`}
                </button>
                <span style={{ fontSize: 11.5, color: "var(--adm-muted)" }}>
                  {row?.created_at
                    ? `Updated ${new Date(row.created_at * 1000).toLocaleDateString()}`
                    : "Default policy"}
                </span>
              </div>
            </div>
          </div>
        ))}

        <div className="adm-panel" style={{ opacity: 0.85 }}>
          <div className="adm-panel-head">
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <h2>Legend</h2>
                <span className="adm-pill warn">Coming soon</span>
              </div>
              <p style={{ marginTop: 4 }}>
                Future high-volume tier shown on the landing page. Pricing anchor and D1 policy key
                are not published yet.
              </p>
            </div>
          </div>
          <div style={{ fontSize: 13, color: "var(--adm-slate)", lineHeight: 1.55 }}>
            <p style={{ margin: "0 0 10px" }}>
              When ready to launch:
            </p>
            <ul style={{ margin: 0, paddingLeft: 18, display: "flex", flexDirection: "column", gap: 6 }}>
              <li>Add <code>legend</code> to the API entitlement policy schema.</li>
              <li>Create the Dodo Payments product &amp; link checkout.</li>
              <li>Update the Creator pricing note (currently launching at $4.99/mo).</li>
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}
