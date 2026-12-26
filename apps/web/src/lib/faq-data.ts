export const FAQS = [
  {
    id: "setup",
    question: "How do I get started?",
    answer:
      "Add OneReply to Chrome and sign in. Open a post on x.com, open the extension and choose Draft reply. You can try it before setting up a voice profile.",
  },
  {
    id: "demo",
    question: "Can I try OneReply without installing it?",
    answer:
      "The demo lets you switch between sample replies, edit them and copy your version. To draft a reply to a real post, you’ll need the Chrome extension.",
  },
  {
    id: "voice",
    question: "How does OneReply match my voice?",
    answer:
      "You can save a voice profile and custom guidance in Voice Studio. When enabled, OneReply uses the saved profile to shape drafts.",
  },
  {
    id: "autopost",
    question: "Does OneReply auto-post on my account?",
    answer:
      "No. It drafts and can insert text into the reply composer. You review and choose whether to post it yourself.",
  },
  {
    id: "privacy",
    question: "What happens to the posts I reply to?",
    answer:
      "The extension can read the active post, related thread context, and media or link details. Groq, Google Gemini or NVIDIA may process your request. Our privacy policy explains what we store and how to delete it.",
  },
  {
    id: "pricing",
    question: "What is included in the Free plan?",
    answer:
      "You get 20 replies per day (resets at midnight UTC), the Chrome side panel and inline reply tools, text and thread context, and a personal Voice Studio profile. Upgrade to Creator ($4.99/month) for 500 replies per day and image and screenshot context.",
  },
  {
    id: "shortcut",
    question: "Are there keyboard shortcuts?",
    answer:
      "Command+Enter on Mac or Ctrl+Enter on Windows and Linux inserts the current draft into X's reply composer. Command/Ctrl+Z undoes a draft revision, and Shift+Command/Ctrl+Z or Ctrl+Y redoes it. In the optional angle field, Enter applies the angle and Shift+Enter adds a line.",
  },
  {
    id: "cancel",
    question: "How do I manage my Creator subscription?",
    answer:
      "Open Billing in your dashboard to see upgrade options or manage an existing subscription. If you cancel, you keep Creator until the end of your billing period.",
  },
] as const;
