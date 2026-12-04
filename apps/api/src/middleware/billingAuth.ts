import { verifyToken } from "@clerk/backend";
import type { Context, Next } from "hono";
import type { Bindings, Variables } from "../types";

/** Billing identity is always a verified Clerk web session, never an extension token. */
export async function billingAuth(c: Context<{ Bindings: Bindings; Variables: Variables }>, next: Next) {
  const header = c.req.header("Authorization");
  const token = header?.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token || token.startsWith("onereply_ext_") || token.startsWith("guest_")) {
    return c.json({ error: "A signed-in web session is required" }, 401);
  }
  if (!c.env.CLERK_SECRET_KEY || c.env.CLERK_SECRET_KEY.includes("dummy")) {
    return c.json({ error: "Billing authentication is not configured" }, 503);
  }
  const authorizedParties = [c.env.WEB_APP_ORIGIN, ...(c.env.ENVIRONMENT !== "production" ? ["http://localhost:3000", "http://127.0.0.1:3000"] : [])]
    .filter((party): party is string => !!party);
  if (!authorizedParties.length) return c.json({ error: "Billing web origin is not configured" }, 503);
  let userId: string;
  try {
    const payload = await verifyToken(token, { secretKey: c.env.CLERK_SECRET_KEY, authorizedParties });
    if (!payload.sub) return c.json({ error: "Invalid Clerk session" }, 401);
    userId = payload.sub;
  } catch { return c.json({ error: "Invalid Clerk session" }, 401); }
  const db = c.env.DB;
  if (!db) return c.json({ error: "Billing is temporarily unavailable", code: "DB_UNAVAILABLE" }, 503);
  try {
    const user = await db.prepare("SELECT status FROM users WHERE id = ?").bind(userId).first<{ status: string }>();
    if (user?.status === "deleted") return c.json({ error: "Account is deleted" }, 403);
    c.set("userId", userId);
    c.set("userStatus", user?.status === "suspended" ? "suspended" : "active");
    c.set("authMethod", "clerk");
  } catch {
    return c.json({ error: "Billing authentication is temporarily unavailable" }, 503);
  }
  await next();
}
