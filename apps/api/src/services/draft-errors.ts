import type { AiProviderError } from "./ai";

// Upstream 429s are service capacity failures. The extension reserves 429 for user quotas.
export function draftError(err: AiProviderError) {
  const last = err.attempts.at(-1);
  if (last?.outcome === "timeout" || last?.statusCode === 408 || last?.statusCode === 504) {
    return { status: 504, code: "DRAFT_TIMEOUT", error: "Drafting took too long. Please try again." };
  }
  if (last?.statusCode === 429) {
    return { status: 503, code: "DRAFT_BUSY", error: "OneReply is busy. Wait a minute and try again." };
  }
  if (last?.statusCode === 413 || (last?.statusCode === 400 && /context_length_exceeded|context window/i.test(last.errorMessage || ""))) {
    return { status: 422, code: "DRAFT_TOO_LONG", error: "There’s too much context. Shorten your input or turn off thread context and try again." };
  }
  if (last?.errorMessage === "Empty shaped output" || last?.errorMessage === "Gemini returned no complete draft: SAFETY") {
    return { status: 422, code: "DRAFT_INCOMPLETE", error: "Couldn’t draft a reply from this context. Try rephrasing your take." };
  }
  return { status: 503, code: "DRAFT_UNAVAILABLE", error: "Drafting is temporarily unavailable. Please try again shortly." };
}
