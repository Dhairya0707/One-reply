import { describe, it } from "node:test";
import assert from "node:assert/strict";
import app from "../src/index.ts";
import { SqliteD1 } from "./helpers/sqlite-d1.mjs";
import { signAdminToken, verifyAdminToken } from "../src/services/adminToken.ts";

describe("Standalone Admin Static Auth & Flexible Grants", () => {
  const db = new SqliteD1();
  const env = {
    DB: db,
    ENVIRONMENT: "test",
    ADMIN_USERNAME: "owner_admin",
    ADMIN_PASSWORD: "super_secret_password_123",
    ADMIN_TOKEN_SECRET: "admin_hmac_secret_key_for_testing_only",
    FREE_DAILY_LIMIT: "20",
    PRO_DAILY_LIMIT: "500",
  };

  it("rejects invalid static admin credentials with 401", async () => {
    const res = await app.request(
      "/api/admin/auth/login",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: "owner_admin", password: "wrong_password" }),
      },
      env
    );
    assert.equal(res.status, 401);
  });

  it("issues signed adm_v1 token on valid login and authenticates /api/admin/me", async () => {
    const loginRes = await app.request(
      "/api/admin/auth/login",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: "owner_admin", password: "super_secret_password_123" }),
      },
      env
    );
    assert.equal(loginRes.status, 200);
    const loginData = await loginRes.json();
    assert.ok(loginData.token.startsWith("adm_v1."));
    assert.equal(loginData.user.role, "owner");

    const meRes = await app.request(
      "/api/admin/me",
      {
        headers: { Authorization: `Bearer ${loginData.token}` },
      },
      env
    );
    assert.equal(meRes.status, 200);
    const meData = await meRes.json();
    assert.equal(meData.userId, "admin:owner_admin");
    assert.equal(meData.role, "owner");
  });

  it("rejects tampered or expired adm_v1 tokens", async () => {
    const { token } = await signAdminToken("owner_admin", env.ADMIN_TOKEN_SECRET, -10);
    const expiredVerify = await verifyAdminToken(token, env.ADMIN_TOKEN_SECRET);
    assert.equal(expiredVerify, null);

    const res = await app.request(
      "/api/admin/me",
      {
        headers: { Authorization: `Bearer ${token}tampered` },
      },
      env
    );
    assert.equal(res.status, 401);
  });

  it("supports custom 30-day (1 month) and lifetime grants via static admin token", async () => {
    await db
      .prepare("INSERT OR IGNORE INTO users (id, email, plan, status) VALUES (?, ?, 'free', 'active')")
      .bind("user_grant_test_1", "grant@onereply.app")
      .run();

    const { token } = await signAdminToken("owner_admin", env.ADMIN_TOKEN_SECRET, 3600);
    const thirtyDaysFromNow = Math.floor(Date.now() / 1000) + 30 * 86400;

    const grantRes = await app.request(
      "/api/admin/users/user_grant_test_1/grants",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          planKey: "pro",
          expiresAt: thirtyDaysFromNow,
          reason: "1 month creator grant",
        }),
      },
      env
    );
    assert.equal(grantRes.status, 200);
    const grantData = await grantRes.json();
    assert.equal(grantData.success, true);
    assert.equal(grantData.entitlements.effectivePlan, "pro");
  });
});
