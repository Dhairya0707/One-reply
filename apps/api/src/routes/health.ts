import { geminiModel } from "../providers/gemini";
import { Hono } from "hono";
import { Bindings, Variables } from "../types";
import { groqPool } from "../providers/groq";

export const healthRoute = new Hono<{ Bindings: Bindings; Variables: Variables }>();

healthRoute.get("/health", (c) => {
  groqPool.initialize(c.env.GROQ_API_KEYS, c.env.GROQ_API_KEY);

  return c.json({
    status: "ok",
    service: "onereply-api",
    timestamp: new Date().toISOString(),
    environment: c.env.ENVIRONMENT || "development",
    videoAnalysisEnabled: c.env.VIDEO_ANALYSIS_ENABLED === "true",
    providers: {
      groq: {
        configured: groqPool.hasKeys(),
        keyCount: groqPool.getKeyCount(),
        model: c.env.GROQ_MODEL || "qwen/qwen3.8-27b",
      },
      gemini: {
        configured: Boolean(c.env.GEMINI_API_KEY),
        model: geminiModel,
      },
      nvidia: {
        configured: Boolean(c.env.NVIDIA_API_KEY),
        model: c.env.NVIDIA_MODEL || "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning",
      },
      liveWebSearch: {
        enabled: c.env.LIVE_WEB_SEARCH_ENABLED === "true",
        configured: Boolean(c.env.TINYFISH_API_KEY || c.env.SERPER_API_KEY),
        provider: c.env.TINYFISH_API_KEY ? "tinyfish" : c.env.SERPER_API_KEY ? "serper" : null,
      },
    },
    database: {
      d1_bound: Boolean(c.env.DB),
    },
  });
});
