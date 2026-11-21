import { Hono } from "hono";
import { Bindings, Variables } from "../types";
import { clerkAuth } from "../middleware/auth";

export const meRoute = new Hono<{ Bindings: Bindings; Variables: Variables }>();

meRoute.get("/api/me", clerkAuth, async (c) => {
  const userId = c.get("userId");
  const userEmail = c.get("userEmail");
  const userPlan = c.get("userPlan") || "free";
  const db = c.env.DB;

  let createdAt = Math.floor(Date.now() / 1000);
  if (db) {
    const row: any = await db
      .prepare(`SELECT created_at FROM users WHERE id = ?`)
      .bind(userId)
      .first();

    if (row?.created_at) {
      createdAt = row.created_at;
    }
  }

  const isGuest = userId.startsWith("guest_") || userId === "user_dev_guest";

  return c.json({
    id: isGuest ? "guest" : userId,
    email: userEmail || null,
    plan: userPlan,
    isGuest,
    createdAt: new Date(createdAt * 1000).toISOString(),
  });
});

meRoute.delete("/api/me", clerkAuth, async (c) => {
  const userId = c.get("userId");
  const db = c.env.DB;

  if (db) {
    // Foreign key ON DELETE CASCADE automatically purges preferences, voice profiles, and usage
    await db.prepare(`DELETE FROM users WHERE id = ?`).bind(userId).run();
  }

  return c.json({
    success: true,
    message: "User account and all associated preferences, voice profiles, and usage history deleted.",
  });
});
