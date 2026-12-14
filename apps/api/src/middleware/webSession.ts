import { verifyToken } from "@clerk/backend";
import type { Bindings } from "../types";

export function webOrigins(env: Bindings): string[] {
  const local = env.ENVIRONMENT === "development" || env.ENVIRONMENT === "test";
  const origins = local ? ["http://localhost:3000", "http://127.0.0.1:3000"] : [];
  if (env.WEB_APP_ORIGIN) {
    const url = new URL(env.WEB_APP_ORIGIN);
    if (url.origin !== env.WEB_APP_ORIGIN || (!local && url.protocol !== "https:")) {
      throw new Error("Invalid web origin");
    }
    origins.push(url.origin);
  }
  if (!origins.length) throw new Error("Missing web origin");
  return origins;
}

export async function verifyWebSession(token: string, env: Bindings) {
  const authorizedParties = webOrigins(env);
  const payload = await verifyToken(token, {
    secretKey: env.CLERK_SECRET_KEY || undefined,
    jwtKey: env.CLERK_PEM_PUBLIC_KEY || undefined,
    authorizedParties,
  });
  // Clerk can omit azp for non-browser sessions. These routes require a browser.
  if (!payload.azp || !authorizedParties.includes(payload.azp)) {
    throw new Error("Invalid web session origin");
  }
  return payload;
}
