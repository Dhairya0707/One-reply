import { Hono } from "hono";
import { Bindings, Variables } from "../types";
import { clerkAuth, signExtensionToken } from "../middleware/auth";

export const authRoute = new Hono<{ Bindings: Bindings; Variables: Variables }>();

/**
 * Issue a Long-Lived Extension Session Token (90 Days)
 * Authenticated via current Clerk session or existing valid extension token.
 * Enables the Chrome Extension to remain authenticated across browser restarts
 * and inactive periods without re-prompting the user.
 */
async function handleExtensionTokenIssue(c: any) {
  const userId = c.get("userId");
  const userEmail = c.get("userEmail");
  const userPlan = c.get("userPlan") || "free";

  if (!userId || userId.startsWith("guest_")) {
    return c.json(
      {
        error: "Unauthorized: Sign in required to issue extension token.",
        requiresAuth: true,
      },
      401
    );
  }

  const secret = c.env.CLERK_SECRET_KEY;
  if (!secret || secret.includes("dummy")) {
    return c.json({ error: "Extension authentication is not configured" }, 503);
  }
  // 90 days in seconds = 90 * 24 * 60 * 60 = 7,776,000s
  const expiresInSeconds = 90 * 24 * 60 * 60;

  const token = await signExtensionToken(
    {
      sub: userId,
      email: userEmail || null,
      plan: userPlan,
    },
    secret,
    expiresInSeconds
  );

  return c.json({
    success: true,
    token,
    expiresIn: expiresInSeconds,
    expiresAt: new Date(Date.now() + expiresInSeconds * 1000).toISOString(),
    user: {
      id: userId,
      email: userEmail || null,
      plan: userPlan,
    },
  });
}

authRoute.post("/api/auth/extension-token", clerkAuth, handleExtensionTokenIssue);
authRoute.get("/api/auth/extension-token", clerkAuth, handleExtensionTokenIssue);
