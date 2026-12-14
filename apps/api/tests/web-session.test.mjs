import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { verifyWebSession } from "../src/middleware/webSession.ts";

test("production Clerk sessions require an exact approved browser origin", async () => {
  const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const env = {
    ENVIRONMENT: "production",
    CLERK_PEM_PUBLIC_KEY: publicKey.export({ type: "spki", format: "pem" }),
    WEB_APP_ORIGIN: "https://app.example.org",
  };
  const encode = data => Buffer.from(JSON.stringify(data)).toString("base64url");
  const token = azp => {
    const now = Math.floor(Date.now() / 1000);
    const header = encode({ alg: "RS256", typ: "JWT", kid: "fixture" });
    const body = encode({ sub: "user_fixture", azp, iat: now, nbf: now - 5, exp: now + 60 });
    const input = header + "." + body;
    return input + "." + sign("sha256", Buffer.from(input), privateKey).toString("base64url");
  };
  const valid = token(env.WEB_APP_ORIGIN);
  assert.equal((await verifyWebSession(valid, env)).sub, "user_fixture");
  for (const origin of [undefined, "", "http://localhost:3000", "https://app.example.org.invalid"]) {
    await assert.rejects(verifyWebSession(token(origin), env));
  }
  for (const origin of [undefined, "http://app.example.org", "https://app.example.org/path"]) {
    await assert.rejects(verifyWebSession(valid, { ...env, WEB_APP_ORIGIN: origin }));
  }
});
