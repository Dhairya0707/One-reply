#!/usr/bin/env node
/**
 * Builds and deploys an isolated UI preview Worker (`onereply-preview`) on Cloudflare
 * without touching the production `onereply` Worker or `onereply.cc.cd` domain.
 *
 * Uses the test-mode Clerk keys from `.env.local` (`pk_test_` / `sk_test_`) so
 * sign-in, sign-up, and dashboard UI work cleanly on `*.workers.dev`.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const webDir = path.resolve(import.meta.dirname, "..");

function parseEnvFile(filePath) {
  const out = {};
  if (!existsSync(filePath)) return out;
  for (const rawLine of readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    const val = line.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    out[key] = val;
  }
  return out;
}

const localEnv = parseEnvFile(path.join(webDir, ".env.local"));
const prodEnv = parseEnvFile(path.join(webDir, ".env.production.local"));

const previewUrl =
  process.env.PREVIEW_SITE_URL ||
  "https://onereply-preview.onereply-api.workers.dev";
const previewApiUrl =
  process.env.PREVIEW_API_URL ||
  prodEnv.NEXT_PUBLIC_API_URL ||
  "https://api.onereply.cc.cd";

const clerkPubKey = localEnv.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
const clerkSecretKey = localEnv.CLERK_SECRET_KEY;

if (!clerkPubKey || !clerkPubKey.startsWith("pk_test_")) {
  console.error(
    "Missing pk_test_ NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY in apps/web/.env.local (needed so Clerk works on *.workers.dev)."
  );
  process.exit(1);
}

const buildEnv = {
  ...process.env,
  NODE_ENV: "production",
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: clerkPubKey,
  CLERK_SECRET_KEY: clerkSecretKey || "",
  NEXT_PUBLIC_SITE_URL: previewUrl,
  NEXT_PUBLIC_API_URL: previewApiUrl,
  NEXT_PUBLIC_API_BASE_URL: previewApiUrl,
  NEXT_PUBLIC_CHROME_WEB_STORE_URL:
    prodEnv.NEXT_PUBLIC_CHROME_WEB_STORE_URL ||
    "https://chromewebstore.google.com/detail/onereply/klanimijaaacdfjflcplimpjocldiaoo",
};

const run = (cmd, args, opts = {}) => {
  const res = spawnSync(cmd, args, {
    cwd: webDir,
    stdio: "inherit",
    env: buildEnv,
    ...opts,
  });
  if (res.status !== 0) {
    process.exit(res.status ?? 1);
  }
};

console.log(`\n→ Building OpenNext bundle for preview Worker (onereply-preview)...`);
console.log(`  Site URL: ${previewUrl}`);
console.log(`  API URL:  ${previewApiUrl}`);
console.log(`  Clerk:    test mode (${clerkPubKey.slice(0, 12)}...)\n`);

run("npx", ["opennextjs-cloudflare", "build"]);

console.log(`\n→ Deploying to separate Cloudflare Worker: onereply-preview...`);
run("npx", ["wrangler", "deploy", "--config", "wrangler.preview.jsonc"]);

if (clerkSecretKey) {
  console.log(`\n→ Syncing test CLERK_SECRET_KEY secret to onereply-preview...`);
  try {
    execFileSync(
      "npx",
      [
        "wrangler",
        "secret",
        "put",
        "CLERK_SECRET_KEY",
        "--config",
        "wrangler.preview.jsonc",
      ],
      {
        cwd: webDir,
        input: `${clerkSecretKey}\n`,
        stdio: ["pipe", "inherit", "inherit"],
        env: buildEnv,
      }
    );
  } catch {
    console.warn("Warning: could not push CLERK_SECRET_KEY automatically.");
  }
}

console.log(`\n✓ Preview deployed cleanly! Share this URL with your friend:`);
console.log(`  ${previewUrl}\n`);
