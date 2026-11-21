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
    origin: (origin) => {
      // Allow Chrome Extension origins (chrome-extension://<id>)
      if (origin.startsWith("chrome-extension://")) return origin;
      // Allow localhost and staging / production domains
      if (
        origin.includes("localhost") ||
        origin.includes("127.0.0.1") ||
        origin.endsWith("onereply.app") ||
        origin.endsWith("workers.dev")
      ) {
        return origin;
      }
      return "*";
    },
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization", "Accept"],
    maxAge: 86400,
  })
);

// 2. Centralized Error Handler
app.onError((err, c) => {
  console.error("API Error:", err);
  const status = (err as any).status || 500;
  return c.json(
    {
      error: err.message || "Internal server error",
      timestamp: new Date().toISOString(),
    },
    status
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
