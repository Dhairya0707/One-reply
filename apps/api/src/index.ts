import { Hono } from "hono";
import { cors } from "hono/cors";
import { Bindings, Variables } from "./types";
import { healthRoute } from "./routes/health";
import { meRoute } from "./routes/me";
import { generateRoute } from "./routes/generate";
import { refineRoute } from "./routes/refine";
import { preferencesRoute } from "./routes/preferences";
import { voiceRoute } from "./routes/voice";
import { usageRoute } from "./routes/usage";
import { authRoute } from "./routes/auth";

const app = new Hono<{ Bindings: Bindings; Variables: Variables }>();

// 1. CORS Configuration for Chrome Extension and Web Dashboard
app.use(
  "*",
  cors({
    origin: (origin, c) => {
      const localWebOrigins = new Set(["http://localhost:3000", "http://127.0.0.1:3000"]);
      if (c.env.ENVIRONMENT !== "production" && localWebOrigins.has(origin)) return origin;
      if (c.env.WEB_APP_ORIGIN && origin === c.env.WEB_APP_ORIGIN) return origin;
      if (c.env.EXTENSION_ORIGIN && origin === c.env.EXTENSION_ORIGIN) return origin;
      if (c.env.ENVIRONMENT !== "production" && origin.startsWith("chrome-extension://")) return origin;
      return undefined;
    },
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization", "Accept"],
    maxAge: 86400,
  })
);

// 2. Centralized Error Handler
app.onError((err, c) => {
  const status = Number.isInteger((err as any).status) ? (err as any).status : 500;
  const isDev = c.env.ENVIRONMENT !== "production";
  console.error("API request failed", {
    status,
    method: c.req.method,
    path: c.req.path,
    name: err.name || "Error",
    message: err.message,
    ...(isDev ? { stack: err.stack } : {}),
  });
  return c.json(
    {
      error: status >= 500 ? (isDev && err.message ? err.message : "Internal server error") : (err.message || "Request failed"),
      timestamp: new Date().toISOString(),
    },
    status as any
  );
});

// 3. Mount Routes
app.route("/", healthRoute);
app.route("/", meRoute);
app.route("/", generateRoute);
app.route("/", refineRoute);
app.route("/", preferencesRoute);
app.route("/", voiceRoute);
app.route("/", usageRoute);
app.route("/", authRoute);

export default app;
