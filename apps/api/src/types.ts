export interface Bindings {
  DB: D1Database;
  ENVIRONMENT: string;
  REPLY_MEMORY_ENABLED?: string;
  REPLY_MEMORY_HOLDOUT_PERCENT?: string;
  WEB_APP_ORIGIN?: string;
  EXTENSION_ORIGIN?: string;
  ALLOW_GUEST_ACCESS?: string; // "true" to allow 20 free drafts without login; "false" to require login
  CLERK_PUBLISHABLE_KEY?: string;
  CLERK_SECRET_KEY?: string;
  CLERK_PEM_PUBLIC_KEY?: string;
  GROQ_API_KEYS?: string; // Comma-separated list of up to 5 Groq keys
  GROQ_API_KEY?: string;
  REPLY_REPAIR_ENABLED?: string;
  GROQ_MODEL?: string;
  ENHANCEMENT_GROQ_MODEL?: string;
  VIDEO_ANALYSIS_ENABLED?: string;
  GEMINI_API_KEY?: string;
  GROQ_PROMPT_CHAR_LIMIT?: string;
  NVIDIA_API_KEY?: string;
  NVIDIA_MODEL?: string;
  NVIDIA_WEB_MODEL?: string;
  NVIDIA_VOICE_MODEL?: string;
  NVIDIA_VOICE_FALLBACK_MODEL?: string;
  TINYFISH_API_KEY?: string;
  SERPER_API_KEY?: string;
  LIVE_WEB_SEARCH_ENABLED?: string;
  FREE_DAILY_LIMIT?: string;
  PRO_DAILY_LIMIT?: string;
  DODO_PAYMENTS_API_KEY?: string;
  DODO_PAYMENTS_WEBHOOK_KEY?: string;
  DODO_PAYMENTS_ENVIRONMENT?: "test_mode" | "live_mode";
  DODO_BUSINESS_ID?: string;
  DODO_BRAND_ID?: string;
  DODO_CREATOR_PRODUCT_ID?: string;
  DODO_BILLING_ENABLED?: string;
  DODO_CHECKOUT_APPROVED?: string;
  BILLING_EVENTS?: Queue<{ webhookEventId: string }>;
  API_IP_LIMITER?: RateLimit;
  LANGFUSE_PUBLIC_KEY?: string;
  LANGFUSE_SECRET_KEY?: string;
  LANGFUSE_BASE_URL?: string;
  LANGFUSE_LOG_CONTENT?: string;
  CLOUDFLARE_ACCOUNT_ID?: string;
  CLOUDFLARE_API_TOKEN?: string;
  CLERK_WEBHOOK_SECRET?: string;
  ADMIN_BOOTSTRAP_USER_IDS?: string;
  ADMIN_USERNAME?: string;
  ADMIN_PASSWORD?: string;
  ADMIN_TOKEN_SECRET?: string;
  ADMIN_APP_ORIGIN?: string;
  RELEASE_VERSION?: string;
}

export type OperationType = "generation" | "refine" | "voice_analysis";

export interface Variables {
  userId: string;
  userEmail?: string;
  userPlan: "free" | "pro";
  userStatus?: "active" | "suspended" | "deleted";
  authMethod?: "clerk" | "extension" | "guest" | "admin_static";
  requestId?: string;
  traceId?: string;
  adminRole?: "owner" | "support";
  executionCtx?: { waitUntil(promise: Promise<unknown>): void };
}

export interface AuthenticatedUser {
  id: string;
  email: string | null;
  plan: "free" | "pro";
}

export interface UserPreferences {
  tone: string;
  style: string;
  length: string;
  allowEmoji: boolean;
  useMyVoice: boolean;
  tactic: string;
  pitch: string;
  spin: string;
  algoMode: boolean;
  humanTone: boolean;
  contextAware: boolean;
  mode: "auto" | "manual";
  autoStart: boolean;
}

export interface VoiceProfile {
  profileMarkdown: string;
  customGuidance: string;
}

export interface DailyUsage {
  dateUtc: string;
  generationCount: number;
  refineCount: number;
  limit: number;
  remaining: number;
  plan: "free" | "pro";
}
