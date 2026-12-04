import { Context, Next } from "hono";
import { verifyToken } from "@clerk/backend";
import { Bindings, Variables } from "../types";

/**
 * Base64 URL safe encode/decode helpers for Web Crypto
 */
function base64UrlEncode(str: string): string {
  return btoa(unescape(encodeURIComponent(str)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function base64UrlDecode(str: string): string {
  const base64 = str.replace(/-/g, "+").replace(/_/g, "/");
  return decodeURIComponent(escape(atob(base64)));
}

/**
 * Signs a 90-day Extension Session Token using HMAC-SHA256
 */
export async function signExtensionToken(
  payload: { sub: string; email?: string | null; plan?: string },
  secret: string,
  expiresInSeconds = 90 * 24 * 60 * 60 // 90 days default
): Promise<string> {
  if (!secret || secret.includes("dummy")) {
    throw new Error("CLERK_SECRET_KEY must be configured to issue extension tokens");
  }
  const now = Math.floor(Date.now() / 1000);
  const tokenPayload = {
    sub: payload.sub,
    email: payload.email || null,
    plan: payload.plan || "free",
    type: "onereply_ext",
    iat: now,
    exp: now + expiresInSeconds,
  };

  const b64Payload = base64UrlEncode(JSON.stringify(tokenPayload));

  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signature = await crypto.subtle.sign("HMAC", key, enc.encode(b64Payload));
  const bin = String.fromCharCode(...new Uint8Array(signature));
  const b64Sig = btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

  return `onereply_ext_${b64Payload}.${b64Sig}`;
}

/**
 * Verifies an Extension Session Token using HMAC-SHA256
 */
export async function verifyExtensionToken(
  token: string,
  secret: string
): Promise<{ sub: string; email: string | null; plan: string; iat: number; exp: number } | null> {
  if (!secret || secret.includes("dummy")) return null;
  if (!token.startsWith("onereply_ext_")) return null;

  const raw = token.slice("onereply_ext_".length);
  const parts = raw.split(".");
  if (parts.length !== 2) return null;

  const [b64Payload, b64Sig] = parts;

  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"]
  );

  const bin = atob(b64Sig.replace(/-/g, "+").replace(/_/g, "/"));
  const sigBytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    sigBytes[i] = bin.charCodeAt(i);
  }

  const valid = await crypto.subtle.verify("HMAC", key, sigBytes, enc.encode(b64Payload));
  if (!valid) return null;

  const payload = JSON.parse(base64UrlDecode(b64Payload));

  const now = Math.floor(Date.now() / 1000);
  if (payload.exp && payload.exp < now) {
    throw new Error("Session token has expired");
  }

  return payload;
}

/**
 * Clerk & Extension Authentication Middleware
 * Validates the Authorization: Bearer <token> header.
 * Supports:
 *  1. 90-day Long-Lived Extension Tokens (`onereply_ext_*`)
 *  2. Clerk Web Client Session JWTs
 * Derives the authenticated user securely on the server.
 * Never trusts client-supplied user IDs.
 */
export async function clerkAuth(c: Context<{ Bindings: Bindings; Variables: Variables }>, next: Next) {
  const authHeader = c.req.header("Authorization");
  let token = "";

  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.slice(7).trim();
  }

  let clerkUserId: string | null = null;
  let userEmail: string | null = null;
  let extensionTokenIat: number | null = null;

  // =========================================================================
  // GUEST ACCESS CONTROL FLAG:
  // Set ALLOW_GUEST_ACCESS="true" in wrangler.json to allow 20 free drafts/day without login.
  // Set ALLOW_GUEST_ACCESS="false" to strictly require login for all users.
  // =========================================================================
  const allowGuest = c.env.ALLOW_GUEST_ACCESS === "true";

  if (!token) {
    if (allowGuest) {
      const clientIp = c.req.header("cf-connecting-ip")?.replace(/[^a-zA-Z0-9]/g, "_") || "local_dev";
      clerkUserId = `guest_${clientIp}`;
      userEmail = null;
    } else {
      return c.json(
        {
          error: "Unauthorized: Sign in required. Create a free OneReply account to access 20 daily replies.",
          requiresAuth: true,
        },
        401
      );
    }
  } else if (token.startsWith("onereply_ext_")) {
    // -------------------------------------------------------------
    // Long-Lived Chrome Extension Session Token (90-day TTL)
    // -------------------------------------------------------------
    try {
      const secret = c.env.CLERK_SECRET_KEY;
      if (!secret || secret.includes("dummy")) {
        return c.json({ error: "Authentication is not configured" }, 503);
      }
      const extPayload = await verifyExtensionToken(token, secret);
      if (!extPayload || !extPayload.sub) {
        return c.json({ error: "Unauthorized: Invalid extension session token signature" }, 401);
      }
      clerkUserId = extPayload.sub;
      userEmail = extPayload.email || null;
      extensionTokenIat = extPayload.iat;
    } catch (err: any) {
      return c.json({ error: `Unauthorized: ${err.message || "Invalid extension session token"}` }, 401);
    }
  } else {
    // -------------------------------------------------------------
    // Standard Clerk Web JWT Verification
    // -------------------------------------------------------------
    try {
      let payload: any = null;

      // In production with a real Clerk Secret Key, verify the cryptographic signature
      if (c.env.CLERK_SECRET_KEY && !c.env.CLERK_SECRET_KEY.includes("dummy")) {
        try {
          payload = await verifyToken(token, { secretKey: c.env.CLERK_SECRET_KEY });
        } catch (verifyErr: any) {
          // If in local development/test with simulated tokens, fallback to structural parsing
          if (c.env.ENVIRONMENT === "development" || c.env.ENVIRONMENT === "test") {
            const parts = token.split(".");
            if (parts.length === 3) {
              const payloadRaw = atob(parts[1].replace(/-/g, "+").replace(/_/g, "/"));
              payload = JSON.parse(payloadRaw);
            } else {
              throw verifyErr;
            }
          } else {
            return c.json({ error: `Unauthorized: Invalid session token (${verifyErr.message || "Cryptographic verification failed"})` }, 401);
          }
        }
      } else {
        if (c.env.ENVIRONMENT !== "development" && c.env.ENVIRONMENT !== "test") {
          return c.json({ error: "Authentication is not configured" }, 503);
        }
        const parts = token.split(".");
        if (parts.length !== 3) {
          return c.json({ error: "Unauthorized: Invalid JWT structure" }, 401);
        }
        const payloadRaw = atob(parts[1].replace(/-/g, "+").replace(/_/g, "/"));
        payload = JSON.parse(payloadRaw);
      }

      // Verify token expiration
      const now = Math.floor(Date.now() / 1000);
      if (payload.exp && payload.exp < now) {
        return c.json({ error: "Unauthorized: Session token has expired" }, 401);
      }

      if (payload.nbf && payload.nbf > now) {
        return c.json({ error: "Unauthorized: Token not active yet" }, 401);
      }

      // Clerk user ID is stored in 'sub' claim (e.g. "user_2...")
      clerkUserId = payload.sub || null;
      userEmail = payload.email || payload.primary_email_address || null;

      if (!clerkUserId) {
        return c.json({ error: "Unauthorized: Token missing subject claim" }, 401);
      }
    } catch (err: any) {
      return c.json({ error: `Unauthorized: Failed to verify authentication token (${err.message})` }, 401);
    }
  }

  // Ensure user is recorded in D1 database
  const db = c.env.DB;
  if (!db) {
    if (c.env.ENVIRONMENT !== "development" && c.env.ENVIRONMENT !== "test") {
      return c.json({ error: "Service temporarily unavailable", code: "DB_UNAVAILABLE" }, 503);
    }
    c.set("userPlan", "free");
    c.set("userStatus", "active");
  } else {
    try {
      const existingUser: any = await db
        .prepare(`SELECT plan, status, ext_token_version, ext_token_min_iat FROM users WHERE id = ?`)
        .bind(clerkUserId)
        .first();

      if (existingUser?.status === "deleted") {
        return c.json({ error: "Account has been deleted", code: "ACCOUNT_DELETED" }, 403);
      }
      if (existingUser?.status === "suspended") {
        return c.json({ error: "Account is suspended", code: "ACCOUNT_SUSPENDED" }, 403);
      }

      if (token.startsWith("onereply_ext_") && existingUser) {
        const minIat = Number(existingUser.ext_token_min_iat || 0);
        const tokenIat = extensionTokenIat || 0;
        if (minIat > 0 && tokenIat > 0 && tokenIat < minIat) {
          return c.json({ error: "Extension session revoked. Please reconnect.", code: "SESSION_REVOKED" }, 401);
        }
      }

      // Upsert user row into D1 (preserving existing plan and status)
      await db
        .prepare(
          `INSERT INTO users (id, email, plan, status, last_seen_at, updated_at)
           VALUES (?, ?, 'free', 'active', unixepoch(), unixepoch())
           ON CONFLICT(id) DO UPDATE SET
             email = COALESCE(excluded.email, users.email),
             last_seen_at = unixepoch(),
             updated_at = unixepoch()`
        )
        .bind(clerkUserId, userEmail)
        .run();

      const userRecord: any = existingUser ?? (await db
        .prepare(`SELECT plan, status FROM users WHERE id = ?`)
        .bind(clerkUserId)
        .first());

      c.set("userPlan", (userRecord?.plan as "free" | "pro") || "free");
      c.set("userStatus", (userRecord?.status as "active" | "suspended" | "deleted") || "active");
    } catch {
      if (c.env.ENVIRONMENT !== "development" && c.env.ENVIRONMENT !== "test") {
        return c.json({ error: "Service temporarily unavailable", code: "DB_UNAVAILABLE" }, 503);
      }
      c.set("userPlan", "free");
      c.set("userStatus", "active");
    }
  }

  c.set("authMethod", token.startsWith("guest_") ? "guest" : token.startsWith("onereply_ext_") ? "extension" : "clerk");
  c.set("userId", clerkUserId);
  c.set("userEmail", userEmail || undefined);

  await next();
}
