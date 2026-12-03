import { Context, Next } from "hono";
import { verifyToken } from "@clerk/backend";
import type { Bindings, Variables } from "../types";
import { logStructured } from "../services/observability";

export async function adminAuth(
  c: Context<{ Bindings: Bindings; Variables: Variables }>,
  next: Next
) {
  const authHeader = c.req.header("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return c.json({ error: "Unauthorized: Missing session token" }, 401);
  }

  const token = authHeader.slice(7).trim();
  if (!token || token.startsWith("guest_") || token.startsWith("onereply_ext_")) {
    return c.json({ error: "Forbidden: Admin endpoints require a Clerk web session" }, 403);
  }

  const secretKey = c.env.CLERK_SECRET_KEY;
  const pemKey = c.env.CLERK_PEM_PUBLIC_KEY;
  if (!secretKey && !pemKey) {
    return c.json({ error: "Admin authentication is not configured" }, 503);
  }

  let clerkUserId: string | null = null;
  try {
    const payload = await verifyToken(token, {
      secretKey: secretKey || undefined,
      jwtKey: pemKey || undefined,
    });
    clerkUserId = payload.sub || null;
  } catch {
    logStructured("warn", "admin_auth_invalid_token", {
      requestId: c.get("requestId") || null,
      path: c.req.path,
    });
    return c.json({ error: "Unauthorized: Invalid Clerk session" }, 401);
  }

  if (!clerkUserId) {
    return c.json({ error: "Unauthorized: Missing subject" }, 401);
  }

  const db = c.env.DB;
  if (!db) {
    return c.json({ error: "Service temporarily unavailable", code: "DB_UNAVAILABLE" }, 503);
  }

  // Optional controlled owner bootstrap from ADMIN_BOOTSTRAP_USER_IDS
  const bootstrapIds = (c.env.ADMIN_BOOTSTRAP_USER_IDS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  let membership = await db
    .prepare("SELECT role, enabled FROM admin_memberships WHERE user_id = ?")
    .bind(clerkUserId)
    .first<{ role: string; enabled: number }>();

  if (!membership && bootstrapIds.includes(clerkUserId)) {
    await db
      .prepare(
        `INSERT OR IGNORE INTO admin_memberships (user_id, role, enabled, version)
         VALUES (?, 'owner', 1, 1)`
      )
      .bind(clerkUserId)
      .run();
    membership = { role: "owner", enabled: 1 };
  }

  if (!membership || membership.enabled !== 1) {
    logStructured("warn", "admin_auth_forbidden", {
      requestId: c.get("requestId") || null,
      path: c.req.path,
    });
    return c.json({ error: "Forbidden: Admin access required" }, 403);
  }

  c.set("userId", clerkUserId);
  c.set("adminRole", membership.role === "support" ? "support" : "owner");
  c.set("authMethod", "clerk");

  await next();
}
