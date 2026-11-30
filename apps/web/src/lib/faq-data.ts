export const FAQS = [
  { id: "voice", question: "1. How does OneReply match my voice?", answer: "You can save a voice profile and custom guidance in Voice Studio. When enabled, OneReply uses the saved profile to shape drafts." },
  { id: "autopost", question: "2. Does OneReply auto-post on my account?", answer: "No. It drafts and can insert text into the reply composer; you review and choose whether to post it yourself." },
  { id: "privacy", question: "3. What happens to the posts I reply to?", answer: "The extension can read the active post, related thread context, and media or link details. The API sends prompt content to Groq or, on fallback, NVIDIA. See the privacy draft for storage and deletion details." },
  { id: "pricing", question: "4. What is included in the Free plan?", answer: "The API is configured for 20 generations per UTC day on free accounts. Account limits and product availability may change." },
  { id: "shortcut", question: "5. Are there keyboard shortcuts?", answer: "Use Command+Enter on Mac or Ctrl+Enter on Windows and Linux inside the side panel to draft. Verify current shortcut behavior in the extension." },
  { id: "cancel", question: "6. Can I purchase the Pro plan?", answer: "No billing or checkout flow is currently connected in the application. Check the contact page for questions." },
] as const;
