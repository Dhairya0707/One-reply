import { describe, it } from "node:test";
import assert from "node:assert/strict";
import app from "../src/index.ts";
import { SqliteD1 } from "./helpers/sqlite-d1.mjs";

describe("production request limiter binding", () => {
  it("rejects requests over the configured edge limit", async () => {
    const response = await app.request("/api/me", { method: "GET", headers: { "CF-Connecting-IP": "203.0.113.10" } }, {
      DB: new SqliteD1(), ENVIRONMENT: "production",
      API_IP_LIMITER: { async limit() { return { success: false }; } },
    });
    assert.equal(response.status, 429);
    assert.equal(response.headers.get("Retry-After"), "60");
  });

  it("fails closed when production request protection is not bound", async () => {
    const response = await app.request("/api/me", { method: "GET" }, {
      DB: new SqliteD1(), ENVIRONMENT: "production",
    });
    assert.equal(response.status, 503);
  });

  it("continues to authentication when the edge limiter allows a request", async () => {
    let key;
    const response = await app.request("/api/me", { method: "GET", headers: { "CF-Connecting-IP": "203.0.113.11" } }, {
      DB: new SqliteD1(), ENVIRONMENT: "production",
      API_IP_LIMITER: { async limit(input) { key = input.key; return { success: true }; } },
    });
    assert.equal(response.status, 401);
    assert.equal(key, "203.0.113.11");
  });
});
