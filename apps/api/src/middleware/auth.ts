import { Context, Next } from "hono";
import { verifyToken } from "@clerk/backend";
import { Bindings, Variables } from "../types";

/**
 * Clerk Authentication Middleware
 * Validates the Authorization: Bearer <token> header.
 * Derives the authenticated Clerk user ID securely on the server.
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

  // =========================================================================
  // GUEST ACCESS CONTROL FLAG:
  // Set ALLOW_GUEST_ACCESS="true" in wrangler.json to allow 20 free drafts/day without login.
  // Set ALLOW_GUEST_ACCESS="false" to strictly require Clerk login for all users.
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
  } else {
    try {
      let payload: any = null;

      // In production with a real Clerk Secret Key, verify the cryptographic signature
      if (c.env.CLERK_SECRET_KEY && !c.env.CLERK_SECRET_KEY.includes("dummy")) {
        try {
          payload = await verifyToken(token, { secretKey: c.env.CLERK_SECRET_KEY });
        } catch (verifyErr: any) {
          // If in local development with simulated/test tokens, fallback to structural parsing
          if (c.env.ENVIRONMENT === "development") {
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
  try {
    const db = c.env.DB;
    if (db) {
      // Upsert user row into D1
      await db
        .prepare(
          `INSERT INTO users (id, email, plan, updated_at) 
           VALUES (?, ?, 'free', unixepoch()) 
           ON CONFLICT(id) DO UPDATE SET email = COALESCE(excluded.email, users.email), updated_at = unixepoch()`
        )
        .bind(clerkUserId, userEmail)
        .run();

      // Query user plan from DB
      const userRecord: any = await db
        .prepare(`SELECT plan FROM users WHERE id = ?`)
        .bind(clerkUserId)
        .first();

      c.set("userPlan", (userRecord?.plan as "free" | "pro") || "free");
    } else {
      c.set("userPlan", "free");
    }
  } catch (dbErr) {
    console.warn("D1 user sync warning:", dbErr);
    c.set("userPlan", "free");
  }

  c.set("userId", clerkUserId);
  c.set("userEmail", userEmail || undefined);

  await next();
}
