export interface Bindings {
  DB: D1Database;
  ENVIRONMENT: string;
  WEB_APP_ORIGIN?: string;
  EXTENSION_ORIGIN?: string;
  ALLOW_GUEST_ACCESS?: string; // "true" to allow 20 free drafts without login; "false" to require login
  CLERK_PUBLISHABLE_KEY?: string;
  CLERK_SECRET_KEY?: string;
  CLERK_PEM_PUBLIC_KEY?: string;
  GROQ_API_KEYS?: string; // Comma-separated list of up to 5 Groq keys
  GROQ_API_KEY?: string;
  GROQ_MODEL?: string;
  NVIDIA_API_KEY?: string;
  NVIDIA_MODEL?: string;
  NVIDIA_VOICE_MODEL?: string;
  NVIDIA_VOICE_FALLBACK_MODEL?: string;
  FREE_DAILY_LIMIT?: string;
  PRO_DAILY_LIMIT?: string;
}

export interface Variables {
  userId: string;
  userEmail?: string;
  userPlan: "free" | "pro";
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
