import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--bg)",
        foreground: "var(--fg)",
        border: "var(--border)",
        "border-strong": "var(--border-strong)",
        muted: "var(--muted)",
        "muted-foreground": "var(--muted-foreground)",
        "muted-strong": "var(--muted-strong)",
        "surface-muted": "var(--surface-muted)",
        faint: "var(--faint)",
        accent: {
          DEFAULT: "var(--accent)",
          strong: "var(--accent-strong)",
          bg: "var(--accent-bg)",
          border: "var(--accent-border)",
        },
        good: {
          DEFAULT: "var(--good)",
          bg: "var(--good-bg)",
          border: "var(--good-border)",
        },
        surface: {
          DEFAULT: "var(--inner-bg)",
          frame: "var(--frame-bg)",
          soft: "var(--soft-bg)",
          tile: "var(--tile-bg)",
          pill: "var(--pill-bg)",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "Satoshi", "Inter", "-apple-system", "sans-serif"],
        display: ["var(--font-display)", "Cabinet Grotesk", "Satoshi", "sans-serif"],
        mono: ["var(--font-mono)", "JetBrains Mono", "monospace"],
      },
      transitionTimingFunction: {
        craft: "cubic-bezier(0.23, 1, 0.32, 1)",
        spring: "cubic-bezier(0.16, 1, 0.3, 1)",
        modal: "cubic-bezier(0.32, 0.72, 0, 1)",
      },
      borderRadius: {
        "craft-outer": "1.35rem",
        "craft-inner": "1.12rem",
      },
      boxShadow: {
        craft: "0 12px 40px rgba(0, 0, 0, 0.35)",
        "craft-card": "0 20px 48px -16px rgba(0, 0, 0, 0.75)",
        specular: "inset 0 1px 0 rgba(255, 255, 255, 0.15)",
      },
    },
  },
  plugins: [],
};

export default config;
