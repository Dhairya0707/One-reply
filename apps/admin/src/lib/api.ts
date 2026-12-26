"use client";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");
const TOKEN_KEY = "onereply_admin_token";
const USER_KEY = "onereply_admin_user";

export interface AdminSessionUser {
  userId: string;
  username?: string;
  role: "owner" | "support";
}

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): AdminSessionUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as AdminSessionUser) : null;
  } catch {
    return null;
  }
}

export function setStoredSession(token: string, user: AdminSessionUser): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearStoredSession(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

function formatApiError(data: unknown, status: number): string {
  if (data && typeof data === "object" && "error" in data) {
    const err = (data as { error: unknown }).error;
    if (typeof err === "string" && err.trim()) return err;
    if (err && typeof err === "object" && "issues" in err && Array.isArray((err as { issues: unknown[] }).issues)) {
      const issues = (err as { issues: Array<{ path?: (string | number)[]; message?: string }> }).issues;
      if (issues.length > 0) {
        const first = issues[0];
        const field = first.path?.length ? `${first.path.join(".")}: ` : "";
        return `${field}${first.message || "Validation error"}`;
      }
    }
  }
  return `Request failed (${status})`;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function adminRequest<T = unknown>(
  path: string,
  options: RequestInit = {},
  requireAuth = true
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };

  if (requireAuth) {
    const token = getStoredToken();
    if (!token) {
      throw new ApiError("Not authenticated", 401);
    }
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && requireAuth) {
      clearStoredSession();
      if (typeof window !== "undefined" && window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }
    throw new ApiError(formatApiError(data, res.status), res.status);
  }
  return data as T;
}

// --- Auth ---

export async function loginAdmin(username: string, password: string) {
  const res = await adminRequest<{
    token: string;
    expiresAt: number;
    user: AdminSessionUser;
  }>(
    "/api/admin/auth/login",
    {
      method: "POST",
      body: JSON.stringify({ username, password }),
    },
    false
  );
  setStoredSession(res.token, res.user);
  return res;
}

export async function getAdminMe() {
  return adminRequest<AdminSessionUser>("/api/admin/me");
}

// --- Overview ---

export interface OverviewResponse {
  dateUtc: string;
  accounts: {
    total: number;
    activeStatus: number;
    suspended: number;
    free: number;
    creator: number;
    active7d: number;
  };
  todayUsage: {
    generations: number;
    refinements: number;
    voiceAnalyses: number;
    failedRequests: number;
  };
}

export function getOverview() {
  return adminRequest<OverviewResponse>("/api/admin/overview");
}

// --- Users ---

export interface AdminUserRow {
  id: string;
  email: string | null;
  plan: "free" | "pro";
  status: "active" | "suspended" | "deleted";
  last_seen_at: number | null;
  created_at: number;
  updated_at: number;
  today_gen?: number;
  today_refine?: number;
  today_voice?: number;
  today_total?: number;
  total_gen?: number;
  total_refine?: number;
  total_voice?: number;
  total_requests?: number;
}

export interface UsersListResponse {
  dateUtc?: string;
  users: AdminUserRow[];
  total: number;
  limit: number;
  offset: number;
}

export function listUsers(params: {
  q?: string;
  status?: string;
  plan?: string;
  sort?: "created" | "usage_today" | "usage_total";
  limit?: number;
  offset?: number;
}) {
  const sp = new URLSearchParams();
  if (params.q) sp.set("q", params.q);
  if (params.status) sp.set("status", params.status);
  if (params.plan) sp.set("plan", params.plan);
  if (params.sort) sp.set("sort", params.sort);
  if (params.limit !== undefined) sp.set("limit", String(params.limit));
  if (params.offset !== undefined) sp.set("offset", String(params.offset));
  const qs = sp.toString();
  return adminRequest<UsersListResponse>(`/api/admin/users${qs ? `?${qs}` : ""}`);
}

export interface OperationQuota {
  baseLimit: number;
  overrideLimit: number | null;
  bonus: number;
  effectiveLimit: number;
  used: number;
  reserved: number;
  remaining: number;
  disabled: boolean;
}

export interface UserEntitlements {
  userId: string;
  status: string;
  basePlan: "free" | "pro";
  effectivePlan: "free" | "pro";
  publicPlanName: string;
  accessSource: string;
  policyVersion: number;
  dateUtc: string;
  resetAt: string;
  features: {
    voiceStudio: boolean;
    refinements: boolean;
  };
  limits: {
    generation: OperationQuota;
    refine: OperationQuota;
    voice_analysis: OperationQuota;
  };
  activeGrant: {
    id: string;
    planKey: string;
    startsAt: number;
    expiresAt: number | null;
    reason: string;
  } | null;
}

export interface UserGrantRow {
  id: string;
  plan_key: string;
  starts_at: number;
  expires_at: number | null;
  revoked_at: number | null;
  reason: string | null;
  created_by: string | null;
  created_at: number;
}

export interface UserRequestLogRow {
  request_id: string;
  operation: string;
  status: string;
  failure_category: string | null;
  created_at: number;
  settled_at: number | null;
  provider: string | null;
  model: string | null;
  latency_ms: number | null;
  total_tokens: number | null;
}

export interface ActivePaidSubscription {
  subscription_id: string;
  customer_id: string;
  product_id: string;
  status: string;
  cancel_at_next_billing_date: number;
  current_period_start: string | null;
  current_period_end: string | null;
  past_due_ends_at: string | null;
  environment: string;
  business_id: string;
}

export interface BillingAuditEventRow {
  id: string;
  user_id?: string | null;
  email?: string | null;
  event_type: string;
  source: string;
  status: string;
  environment: string | null;
  subscription_id: string | null;
  customer_id?: string | null;
  attempt_id: string | null;
  webhook_event_id: string | null;
  message: string | null;
  metadata_json?: string | null;
  request_id?: string | null;
  created_at: number;
}

export interface UserDetailResponse {
  user: AdminUserRow & {
    deleted_at: number | null;
    ext_token_version: number;
    ext_token_min_iat: number | null;
  };
  entitlements: UserEntitlements;
  recentUsage: Array<{
    date_utc: string;
    generation_count: number;
    refine_count: number;
    voice_analysis_count: number;
  }>;
  requestLog?: UserRequestLogRow[];
  grants: UserGrantRow[];
  notes: Array<{
    id: string;
    author_user_id: string;
    note: string;
    created_at: number;
  }>;
  activePaidSubscription?: ActivePaidSubscription | null;
  subscriptions?: Array<{
    subscription_id: string;
    customer_id: string;
    product_id: string;
    status: string;
    cancel_at_next_billing_date: number;
    current_period_start: string | null;
    current_period_end: string | null;
    past_due_ends_at: string | null;
    environment: string;
    synced_at: number;
  }>;
  billingEvents?: BillingAuditEventRow[];
}

export function getUserDetail(id: string) {
  return adminRequest<UserDetailResponse>(`/api/admin/users/${encodeURIComponent(id)}`);
}

export function syncClerkUsers() {
  return adminRequest<{ success: boolean; synced: number }>("/api/admin/users/sync-clerk", {
    method: "POST",
  });
}

export function grantUserAccess(
  id: string,
  payload: { planKey: "pro"; expiresAt: number | null; reason?: string }
) {
  return adminRequest<{ success: boolean; grantId: string; entitlements: UserEntitlements }>(
    `/api/admin/users/${encodeURIComponent(id)}/grants`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export function revokeUserGrant(id: string, grantId: string, reason?: string) {
  return adminRequest<{ success: boolean; entitlements: UserEntitlements }>(
    `/api/admin/users/${encodeURIComponent(id)}/grants/${encodeURIComponent(grantId)}/revoke`,
    {
      method: "POST",
      body: JSON.stringify({ reason: reason || "Owner revoked grant" }),
    }
  );
}

export function updateUserLimits(
  id: string,
  payload: {
    generationDailyLimit: number | null;
    refineDailyLimit: number | null;
    voiceAnalysisDailyLimit: number | null;
    expiresAt?: number | null;
    reason?: string;
  }
) {
  return adminRequest<{ success: boolean; entitlements: UserEntitlements }>(
    `/api/admin/users/${encodeURIComponent(id)}/limits`,
    {
      method: "PUT",
      body: JSON.stringify(payload),
    }
  );
}

export function addQuotaAdjustment(
  id: string,
  payload: { operation: "generation" | "refine" | "voice_analysis"; amount: number; reason?: string }
) {
  return adminRequest<{ success: boolean; adjustmentId: string; entitlements: UserEntitlements }>(
    `/api/admin/users/${encodeURIComponent(id)}/quota-adjustments`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export function suspendUser(id: string, reason?: string) {
  return adminRequest<{ success: boolean; status: string }>(
    `/api/admin/users/${encodeURIComponent(id)}/suspend`,
    {
      method: "POST",
      body: JSON.stringify({ reason: reason || "Owner suspended account" }),
    }
  );
}

export function reactivateUser(id: string, reason?: string) {
  return adminRequest<{ success: boolean; status: string }>(
    `/api/admin/users/${encodeURIComponent(id)}/reactivate`,
    {
      method: "POST",
      body: JSON.stringify({ reason: reason || "Owner reactivated account" }),
    }
  );
}

export function revokeExtensionSessions(id: string, reason?: string) {
  return adminRequest<{ success: boolean; extTokenMinIat: number }>(
    `/api/admin/users/${encodeURIComponent(id)}/revoke-extension-sessions`,
    {
      method: "POST",
      body: JSON.stringify({ reason: reason || "Owner revoked extension sessions" }),
    }
  );
}

// --- Plans ---

export interface PlanPolicyRow {
  id: string;
  version: number;
  plan_key: "free" | "pro";
  public_name: string;
  generation_daily_limit: number;
  refine_daily_limit: number;
  voice_analysis_daily_limit: number;
  allow_voice_studio: number;
  allow_refinements: number;
  effective_from: number;
  published_by: string | null;
  created_at: number;
}

export function listPlans() {
  return adminRequest<{ policies: PlanPolicyRow[] }>("/api/admin/plans");
}

export function publishPlanPolicy(
  plan: "free" | "pro",
  payload: {
    generationDailyLimit: number;
    refineDailyLimit: number;
    voiceAnalysisDailyLimit: number;
    allowVoiceStudio: boolean;
    allowRefinements: boolean;
    reason?: string;
  }
) {
  return adminRequest<{ success: boolean; policyId: string; version: number }>(
    `/api/admin/plans/${plan}/policies`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

// --- Observability ---

export function getObservability(hours: 24 | 168 = 24, probeGroq = false) {
  return adminRequest<Record<string, any>>(
    `/api/admin/observability?hours=${hours}${probeGroq ? "&probeGroq=1" : ""}`
  );
}

// --- Billing ---

export interface BillingResponse {
  environment?: string;
  billingEnabled: boolean;
  subscriptions: Array<{
    id: string;
    user_id: string;
    email: string | null;
    provider_subscription_id: string;
    provider_customer_id: string | null;
    environment?: string | null;
    status: string;
    current_period_end: string | number | null;
    cancel_at_period_end: number;
    updated_at: number;
  }>;
  checkoutAttempts?: Array<{
    id: string;
    user_id: string;
    email: string | null;
    environment: string | null;
    session_id: string | null;
    status: string;
    created_at: number;
    updated_at: number;
  }>;
  webhookEvents: Array<{
    id: string;
    source: string;
    event_id: string;
    event_type: string;
    status: string;
    environment?: string | null;
    resource_id?: string | null;
    attempts: number;
    last_error: string | null;
    received_at: number;
    processed_at: number | null;
  }>;
  billingEvents?: BillingAuditEventRow[];
}

export function getBilling() {
  return adminRequest<BillingResponse>("/api/admin/billing");
}

// --- Audit ---

export interface AuditEntryRow {
  id: string;
  actor_user_id: string;
  target_user_id: string | null;
  action: string;
  reason: string | null;
  before_json: string | null;
  after_json: string | null;
  request_id: string | null;
  created_at: number;
}

export function getAuditLog(limit = 50, offset = 0) {
  return adminRequest<{ entries: AuditEntryRow[]; limit: number; offset: number }>(
    `/api/admin/audit?limit=${limit}&offset=${offset}`
  );
}
