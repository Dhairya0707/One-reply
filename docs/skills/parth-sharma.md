---
name: parth-sharma-craft
version: 3.0.0
description: |
  Master architectural and section craft design system reverse-engineered from Parth Sharma's
  creations across Wensity (wensity.com), Doblique (doblique.com), and Wensity UI (ui.wensity.com).
  Provides the mathematical concentric double-border engine, specular top-edge lighting,
  interactive hover box physics, custom cubic-bezier transitions, studio background shader systems,
  analog film-grain noise, beveled icon tile geometry, color-mix math, and section architectures
  for both light and dark modes. Completely theme-agnostic and production-ready for Tailwind CSS and React.
---

# Parth Sharma Craft: Master Architectural & Micro-Interaction Design System

A complete, production-grade guide to designing, structuring, and implementing hyper-premium web interfaces in the signature style of **Parth Sharma** (creator of **Wensity**, **Doblique**, and **Wensity UI**).

This master skill codifies not only the structural section layouts and concentric double-border geometry, but also the **micro-physics, hover box animations, background depth shaders, analog film grain, beveled icon craft, and color-mix math** that give these interfaces their unmistakable tactile weight and studio-grade polish.

---

## 1. The Core Design Tenets

Parth Sharma's work achieves its signature "hardware-grade" feel through five obsessive craft principles:

1. **Concentric Double-Framing (The Signature Law):**
   Sections, bento tiles, and interactive cards never use flat single borders. They use an outer chassis with hairline border and concentric padding, enclosing an inner surface with a mathematically reduced corner radius ($R_{\text{inner}} = R_{\text{outer}} - P$).
2. **Directional Specular Lighting (The Top Catchlight):**
   Every card, frame, button, and icon tile features an inset 1px top edge reflection (`linear-gradient(90deg, transparent, highlight, transparent)`) simulating overhead studio lighting striking physical glass or beveled metal.
3. **Decoupled 5-Layer Hover Physics:**
   Hover states never abruptly jump. They simultaneously modulate 5 physical layers: border illumination, specular line expansion, ambient occlusion drop shadow deepening, subtle Y-axis float (`translateY(-2px)`), and internal action translation (`translate-x-1`).
4. **Atmospheric Studio Depth (Light, Shader, Grain):**
   Canvases are never sterile flat solid hex colors. Dark canvases use subtle fractal noise grain overlays, slow breathing radial spotlights, and astronomical horizon arcs to evoke high-end hardware keynotes.
5. **Color-Mix Harmony (oklab & srgb):**
   Hover states, subtle tints, and border rings are never hardcoded arbitrary hex codes. They use dynamic `color-mix()` blending into the foreground ink, ensuring perfect optical harmony in both light and dark themes.

---

## 2. The Concentric Double-Border Engine

### The Concentric Radius Law

To eliminate pinched corners, the inner radius must mathematically equal the outer radius minus the surrounding padding channel:

$$\text{Radius}_{\text{inner}} = \text{Radius}_{\text{outer}} - \text{Padding}$$

| Component Role              | Outer Radius                 | Padding ($P$)       | Inner Radius                 | Concentric Ratio Formula                                   |
| :-------------------------- | :--------------------------- | :------------------ | :--------------------------- | :--------------------------------------------------------- |
| **Bento & Master Sections** | `rounded-[1.35rem]` (21.6px) | `p-[3px]`           | `rounded-[1.12rem]` (17.9px) | $21.6\text{px} - 3.6\text{px} \approx 18\text{px}$         |
| **Tool & Content Cards**    | `rounded-[18px]`             | `p-[6px]` (`p-1.5`) | `rounded-[12px]`             | $18\text{px} - 6\text{px} = 12\text{px}$                   |
| **Floating Island Navbar**  | `rounded-2xl` (16px)         | `p-[3px]`           | `rounded-[0.85rem]` (13.6px) | $16\text{px} - 3\text{px} \approx 13\text{px}$             |
| **Pricing Tier Cards**      | `rounded-2xl` (16px)         | `m-1.5` / `p-[6px]` | `rounded-xl` (12px)          | $16\text{px} - 6\text{px} = 10\text{px} \dots 12\text{px}$ |
| **Compact Control / Frame** | `rounded-xl` (12px)          | `p-[3px]`           | `rounded-[9px]`              | $12\text{px} - 3\text{px} = 9\text{px}$                    |
| **Giant Horizon Hero Arcs** | `rounded-t-[6rem]`           | `p-[3px]`           | `rounded-t-[5.8rem]`         | Large radius concentric arc                                |

---

## 3. Interactive Hover Box Engine & Smooth Transitions

Parth Sharma's cards and interactive boxes feel silky and magnetic because hover states are handled as a coordinated multi-property physical response governed by custom cubic-bezier curves.

### 1. The Physics Easing Scale

Never use generic CSS `ease` or `linear`. Use Parth's exact cubic-bezier timing functions:

```css
:root {
  /* The Signature Deceleration Ease: Explosive launch, butter-smooth glide into rest */
  --primitive-ease: cubic-bezier(0.23, 1, 0.32, 1);

  /* Quick Snappy Ease: Used for button taps, toggle switches, and micro-presses */
  --primitive-ease-spring: cubic-bezier(0.16, 1, 0.3, 1);

  /* Natural Motion Ease: Used for dialogs, popovers, and drawer reveals */
  --primitive-ease-modal: cubic-bezier(0.32, 0.72, 0, 1);

  /* Motion Duration Ramp */
  --duration-fast: 80ms; /* Active clicks, micro-switches */
  --duration-fast-exit: 60ms;
  --duration-normal: 160ms; /* Hover card lifts, border glows */
  --duration-normal-exit: 120ms;
  --duration-slow: 240ms; /* Drawer expansions, tab changes */
  --duration-slow-exit: 160ms;
}
```

---

### 2. The 5-Layer Interactive Card Blueprint

When an interactive card or box is hovered, 5 distinct properties transition simultaneously:

```html
<!-- Interactive Double-Frame Hover Card with Full 5-Layer Motion -->
<div
  class="group relative flex h-full flex-col rounded-[1.35rem] border border-[var(--border)] bg-[var(--surface-muted)] p-[3px]
  transition-all duration-200 ease-[var(--primitive-ease)]
  hover:border-[var(--border-strong)] hover:shadow-[0_12px_32px_-8px_rgba(0,0,0,0.12)]
  dark:border-white/[0.075] dark:bg-[#030304]
  dark:hover:border-white/[0.18] dark:hover:shadow-[0_20px_48px_-16px_rgba(0,0,0,0.85)]"
>
  <!-- Inner Concentric Surface with Specular Catchlight and Subtle Float -->
  <div
    class="relative flex flex-1 flex-col justify-between overflow-hidden rounded-[1.12rem] border border-[var(--border)] bg-[var(--double-frame-inner)] p-6 sm:p-7
    transition-all duration-200 ease-[var(--primitive-ease)]
    group-hover:-translate-y-0.5 group-hover:bg-[var(--surface)]
    dark:border-white/[0.065] dark:group-hover:border-white/[0.12]"
  >
    <!-- Top Edge Specular Hairline (Brightens on Hover) -->
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-x-0 top-0 h-px 
        bg-[linear-gradient(90deg,transparent,var(--border-strong),transparent)] 
        transition-opacity duration-200 ease-[var(--primitive-ease)]
        opacity-60 group-hover:opacity-100
        dark:bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.2),transparent)]
        dark:group-hover:bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.45),transparent)]"
    ></div>

    <!-- Content -->
    <div>
      <!-- Beveled Icon Tile -->
      <div
        class="relative inline-flex size-11 items-center justify-center overflow-hidden rounded-xl bg-[var(--surface-muted)] text-[var(--foreground)]
        shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] transition-transform duration-200 ease-[var(--primitive-ease)] group-hover:scale-105"
      >
        <span
          class="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent"
        ></span>
        <svg
          class="size-5"
          fill="none"
          viewBox="-0.5 -0.5 25 25"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M12 2v20M2 12h20" />
        </svg>
      </div>

      <h3
        class="mt-4 text-base font-semibold tracking-tight text-[var(--foreground)]"
      >
        Interactive Module
      </h3>
      <p class="mt-1 text-xs leading-relaxed text-[var(--muted-foreground)]">
        High-precision layout with coordinated micro-elevation physics.
      </p>
    </div>

    <!-- Bottom Action Row with Sliding Arrow -->
    <div
      class="mt-6 flex items-center justify-between border-t border-[var(--border)] pt-3 text-xs font-semibold text-[var(--foreground)]"
    >
      <span>Explore component</span>
      <span
        class="inline-block transition-transform duration-200 ease-[var(--primitive-ease)] group-hover:translate-x-1"
        aria-hidden="true"
        >→</span
      >
    </div>
  </div>
</div>
```

---

## 4. Atmospheric Background Systems & Studio Depth

One of Parth Sharma's biggest secrets is **background depth**. The canvas is never dead flat black or sterile white. It combines:

1. **SVG Analog Film Grain / Noise Overlay**
2. **Breathing Studio Spotlight (Ambient Glow)**
3. **Giant Astronomical Horizon Arcs**
4. **Morphing Aurora Backdrops**

### 1. The SVG Analog Film Grain Overlay

Provides a silky analog texture across dark mode surfaces, preventing color banding and giving panels a tactile, tactile physical grain:

```css
/* High-performance SVG Fractal Noise Grain */
.studio-grain {
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events-none;
  opacity: 0.035; /* 3.5% in light mode */
  mix-blend-mode: overlay;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)' opacity='0.5'/%3E%3C/svg%3E");
}

.dark .studio-grain {
  opacity: 0.055; /* 5.5% in dark mode */
}
```

---

### 2. Breathing Studio Spotlight Keyframes

Simulates dynamic overhead stage lighting that subtly breathes over an 8-second cycle:

```css
@keyframes wensity-spotlight-breathe {
  0%, 100% { opacity: 0.75; transform: translate(-50%, 0) scale(1); }
  50% { opacity: 1; transform: translate(-50%, 0) scale(1.08); }
}

.studio-spotlight {
  position: absolute;
  top: 0;
  left: 50%;
  transform: translate(-50%, 0);
  width: 48rem;
  height: 24rem;
  pointer-events-none;
  background: radial-gradient(ellipse at top, rgba(255, 255, 255, 0.14), transparent 70%);
  filter: blur(48px);
  animation: wensity-spotlight-breathe 8s ease-in-out infinite;
}

.dark .studio-spotlight {
  background: radial-gradient(ellipse at top, rgba(255, 255, 255, 0.08), transparent 70%);
}
```

---

### 3. The Giant Horizon Arc Geometry

Used behind hero content to create an architectural horizon:

```html
<div class="relative w-full overflow-hidden">
  <!-- Giant Concentric Horizon Frame Arc -->
  <div
    class="absolute -left-16 -right-16 top-0 h-[750px] rounded-t-[6rem] border-t border-x border-[var(--border)] bg-transparent p-[3px]
    [box-shadow:0_0_0_1px_rgba(0,0,0,.03),0_2px_4px_rgba(0,0,0,.05)]
    dark:border-white/[0.075] dark:[box-shadow:0_0_0_1px_rgba(255,255,255,.06)]"
  >
    <!-- Inner Concentric Arc -->
    <div
      class="h-full w-full rounded-t-[5.8rem] border-t border-x border-[var(--border)] bg-[var(--surface-muted)]/40 dark:border-white/[0.065] dark:bg-[#030304]/40"
    ></div>
  </div>

  <!-- Content Sits Above Arc -->
  <div class="relative z-10 mx-auto max-w-5xl pt-24 text-center">
    <!-- Hero statements -->
  </div>
</div>
```

---

## 5. Premium Icon Craft & Geometry

Parth Sharma's icons never look generic, stock, or misaligned. They follow strict geometric, container, and beveling rules:

1. **Optical Centering & Sizing Constraints:**
   - **Hero / Primary Feature:** Tile `size-11` (44px) $\rightarrow$ SVG `size-[22px]` (exact 50% ratio).
   - **Standard / FAQ / List:** Tile `size-9` (36px) $\rightarrow$ SVG `size-[18px]`.
   - **Micro / Action:** Tile `size-7` (28px) $\rightarrow$ SVG `size-[14px]`.
2. **Concentric Tile Radius:**
   - Always match the parent card's radius scale: `rounded-xl` (12px) for 44px tiles; `rounded-[10px]` for 36px tiles.
3. **The Specular Top Bevel on Icon Tiles:**
   - Tile container uses `shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]`.
   - A razor-sharp hairline at `top-0`: `<span class="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/50 to-transparent"></span>`.
4. **Stroke Weight & Cap Rules:**
   - Use `viewBox="-0.5 -0.5 25 25"` or standard `24 24` with `stroke-width="1.5"` (or `1.75` for small sizes). Never thick 2px+ strokes.
   - Always specify `stroke-linecap="round"` and `stroke-linejoin="round"`.
5. **Color Harmonization:**
   - The tile background is tinted with `10%` to `15%` of the accent color or dark metal neutral:
     `bg-[var(--accent)]/10 text-[var(--accent)]` or `bg-[var(--surface-muted)] text-[var(--foreground)]`.

---

## 6. Color-Mix Math & Harmonization Science

Parth's sites avoid hardcoded intermediate colors. They use dynamic `color-mix()` calculations in modern CSS:

### 1. Dynamic Hover & Active Surface Math

```css
/* Calculates exact translucent hover tints against any surface automatically */
--primitive-surface-hover: color-mix(
  in srgb,
  var(--foreground) 4%,
  transparent
);
--primitive-surface-active: color-mix(
  in srgb,
  var(--foreground) 7%,
  transparent
);
--primitive-surface-selected: color-mix(
  in srgb,
  var(--foreground) 6%,
  transparent
);

/* In dark mode, slightly increase percentage to account for dark contrast */
.dark {
  --primitive-surface-hover: color-mix(
    in srgb,
    var(--foreground) 5%,
    transparent
  );
  --primitive-surface-active: color-mix(
    in srgb,
    var(--foreground) 10%,
    transparent
  );
  --primitive-surface-selected: color-mix(
    in srgb,
    var(--foreground) 8%,
    transparent
  );
}
```

### 2. The Monochromatic Ink Palette (Metal & Cloud)

Never use dead `rgb(128,128,128)` gray. Use Parth's calibrated metal scale:

- **Metal-950:** `#0B0C0F` (Darkest backdrop foundation)
- **Metal-900:** `#121316` (Primary ink text in light mode, deep card surface)
- **Metal-800:** `#1C1D22` (Elevated control surface)
- **Cloud-50:** `#F5F8FC` (Soft off-white background with minute cool tint)
- **Hairline Line:** `#E4E4E4` (Light mode divider) / `#272727` (Dark mode divider)

---

## 7. Tactile Micro-Interactions & Polish Details

### 1. Keyboard Shortcut Badges (`kbd`)

```html
<kbd
  class="inline-flex items-center gap-0.5 rounded border border-[var(--border)] bg-[var(--surface-muted)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--muted-foreground)] shadow-[inset_0_-1px_0_rgba(0,0,0,0.1)]"
>
  <span>⌘</span>
  <span>K</span>
</kbd>
```

### 2. Live Status Pulsing Dots

```html
<span class="relative flex size-2 items-center justify-center">
  <span
    class="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--accent)] opacity-75"
  ></span>
  <span
    class="relative inline-flex size-1.5 rounded-full bg-[var(--accent)]"
  ></span>
</span>
```

### 3. Tactile Button Click Depression (`active:scale-[0.98]`)

```html
<!-- Primary Button with Inset White Catchlight & Active State -->
<button
  type="button"
  class="group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-xl bg-[var(--cta-bg)] px-4 py-2 text-xs font-semibold text-[var(--cta-fg)]
    shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_1px_2px_rgba(0,0,0,0.2)]
    transition-all duration-150 ease-[var(--primitive-ease)]
    hover:brightness-105 active:scale-[0.98] active:shadow-[inset_0_2px_4px_rgba(0,0,0,0.25)]"
>
  <span
    class="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent"
  ></span>
  <span>Action label</span>
</button>
```

---

## 8. Dual Theme Token Ramp (Theme-Agnostic)

```css
:root {
  color-scheme: light;

  /* Canvas & Foundations */
  --background: #fafafa;
  --foreground: #0a0a0a;
  --surface: #ffffff;
  --surface-muted: #f4f4f5;
  --double-frame-inner: #ffffff;

  /* Borders & Dividers */
  --border: rgba(10, 10, 10, 0.08); /* #0a0a0a14 */
  --border-strong: rgba(10, 10, 10, 0.16); /* #0a0a0a29 */
  --line-hairline: #e4e4e4;

  /* Typography Roles */
  --text-primary: #0a0a0a;
  --text-secondary: #52525b;
  --muted-foreground: #71717a;

  /* Doblique Outer / Inner Tokens */
  --layer-outer: #f6f6f6;
  --layer-outer-ring: rgba(0, 0, 0, 0.07);
  --layer-inner: #ffffff;
  --layer-inner-ring: #e4e4e4;
  --layer-inner-shadow:
    0 1px 2px rgba(0, 0, 0, 0.04), 0 3px 10px -4px rgba(0, 0, 0, 0.08);

  /* Interactive CTAs */
  --cta-bg: #121316;
  --cta-fg: #ffffff;
  --cta-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.16), inset 0 -1px 0 rgba(0, 0, 0, 0.1),
    0 0 0 1px rgba(0, 0, 0, 0.35);

  /* Brand Accent (Pluggable: Red, Sky Blue, Emerald, etc.) */
  --accent: #cd1c18;
  --accent-fg: #ffffff;
  --ring: var(--accent);
}

.dark {
  color-scheme: dark;

  /* Canvas & Foundations */
  --background: #0a0a0b;
  --foreground: #f5f5f6;
  --surface: #111113;
  --surface-muted: #18181b;
  --double-frame-inner: #080809;

  /* Borders & Dividers */
  --border: rgba(255, 255, 255, 0.08); /* #ffffff14 */
  --border-strong: rgba(255, 255, 255, 0.14); /* #ffffff24 */
  --line-hairline: #272727;

  /* Typography Roles */
  --text-primary: #f5f5f6;
  --text-secondary: #a1a1aa;
  --muted-foreground: #a1a1aa;

  /* Doblique Outer / Inner Tokens */
  --layer-outer: #111113;
  --layer-outer-ring: rgba(255, 255, 255, 0.06);
  --layer-inner: #191919;
  --layer-inner-ring: #272727;
  --layer-inner-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.04), 0 3px 10px -4px rgba(0, 0, 0, 0.6);

  /* Interactive CTAs */
  --cta-bg: #f5f5f6;
  --cta-fg: #0a0a0b;
  --cta-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.85), 0 1px 2px rgba(0, 0, 0, 0.5);

  /* Brand Accent */
  --accent: #cd1c18;
  --accent-fg: #ffffff;
  --ring: var(--accent);
}
```

---

## 9. Master Section Blueprints

Every page designed in this system is constructed from a catalog of distinct, highly intentional section architectures:

---

### Section 1: Floating Island Navbar

Navbars never touch viewport edges. They float detached above the page with a decoupled `pointer-events-none` container and a double-framed `backdrop-blur-xl` inner island.

```html
<header
  class="pointer-events-none sticky top-0 z-50 w-full px-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:pt-4"
>
  <div class="pointer-events-auto mx-auto w-full max-w-[52rem]">
    <!-- Outer Double Frame Glass Shell -->
    <div
      class="rounded-2xl border p-[3px] backdrop-blur-xl transition-[background-color,border-color,box-shadow] duration-300
      border-[var(--border)] dark:border-white/[0.075] bg-[var(--surface-muted)]/55 dark:bg-[#030304]/55 shadow-none"
    >
      <!-- Inner Nav Surface (Concentric 0.85rem) -->
      <nav
        class="relative flex items-center justify-between overflow-hidden rounded-[0.85rem] border 
        border-[var(--border)] bg-[var(--double-frame-inner)]/75 dark:border-white/[0.065] px-4 py-2"
      >
        <!-- Top Edge Specular Hairline -->
        <div
          aria-hidden="true"
          class="pointer-events-none absolute inset-x-0 top-0 h-px 
          bg-[linear-gradient(90deg,transparent,var(--border-strong),transparent)] 
          dark:bg-[linear-gradient(90deg,transparent,rgba(255,255,255,.18),transparent)]"
        ></div>

        <!-- Brand Mark -->
        <a
          href="/"
          class="flex items-center gap-2 text-sm font-bold tracking-tight text-[var(--foreground)]"
        >
          <span
            class="inline-block h-4 w-1.5 rounded-full bg-[var(--accent)]"
          ></span>
          <span>Studio</span>
        </a>

        <!-- Center Nav Links -->
        <div class="hidden items-center gap-1 md:flex">
          <a
            href="#work"
            class="rounded-lg px-3 py-1.5 text-xs font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
            >Work</a
          >
          <a
            href="#services"
            class="rounded-lg px-3 py-1.5 text-xs font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
            >Services</a
          >
          <a
            href="#pricing"
            class="rounded-lg px-3 py-1.5 text-xs font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
            >Pricing</a
          >
          <a
            href="#faqs"
            class="rounded-lg px-3 py-1.5 text-xs font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
            >FAQs</a
          >
        </div>

        <!-- Right Action Cluster -->
        <div class="flex items-center gap-2">
          <!-- Theme Toggle -->
          <button
            type="button"
            aria-label="Toggle theme"
            class="flex size-8 items-center justify-center rounded-lg text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
          >
            <svg
              class="size-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
              />
            </svg>
          </button>
          <!-- Tactile Primary Button -->
          <a
            href="#contact"
            class="inline-flex items-center gap-1.5 rounded-lg bg-[var(--cta-bg)] px-3.5 py-1.5 text-xs font-semibold text-[var(--cta-fg)] shadow-[var(--cta-shadow)] transition-transform active:scale-[0.98]"
          >
            <span>Book a call</span>
          </a>
        </div>
      </nav>
    </div>
  </div>
</header>
```

---

### Section 2: Command Hero Section

Features an eyebrow announcement pill, clamp-scaled negative-tracked display typography, gradient phrase highlights with descender clearance, and a dual CTA cluster.

```html
<section
  class="relative mx-auto max-w-5xl px-5 pt-16 pb-20 text-center sm:pt-24 sm:pb-28"
>
  <!-- Eyebrow Pill Badge -->
  <div
    class="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-muted)]/80 p-1 pr-3 text-xs text-[var(--muted-foreground)] backdrop-blur-md"
  >
    <span
      class="rounded-full bg-[var(--accent)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent-fg)]"
    >
      New Release
    </span>
    <span>Explore the component library</span>
    <span aria-hidden="true">↗</span>
  </div>

  <!-- Giant Display Heading with Negative Tracking -->
  <h1
    class="mt-8 text-balance font-extrabold tracking-[-0.035em] text-[var(--foreground)] text-[clamp(2.5rem,6vw,4.5rem)] leading-[0.95]"
  >
    We craft websites and interfaces for
    <span
      class="inline-block pb-[0.2em] -mb-[0.2em] bg-gradient-to-r from-[var(--foreground)] via-[var(--accent)] to-[var(--foreground)] bg-clip-text text-transparent"
    >
      startups and brands
    </span>
  </h1>

  <!-- Shimmering Subtitle -->
  <p
    class="mx-auto mt-6 max-w-2xl text-balance text-base leading-relaxed text-[var(--muted-foreground)] sm:text-lg"
  >
    We design and build bespoke digital experiences that impress on sight and
    turn quiet interest into lasting momentum.
  </p>

  <!-- CTA Button Cluster -->
  <div class="mt-10 flex flex-wrap items-center justify-center gap-3">
    <!-- Primary Tactile CTA with Avatar/Icon -->
    <a
      href="#contact"
      class="inline-flex items-center gap-2 rounded-xl bg-[var(--cta-bg)] px-5 py-2.5 text-sm font-semibold text-[var(--cta-fg)] shadow-[var(--cta-shadow)] transition-all hover:brightness-105 active:scale-95"
    >
      <span>Talk to Founder</span>
      <span
        class="size-5 rounded-full bg-neutral-400/30 overflow-hidden inline-flex items-center justify-center text-xs"
        >🧑‍🦰</span
      >
    </a>

    <!-- Secondary Ghost Button -->
    <a
      href="#work"
      class="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors"
    >
      <span>See our work</span>
      <span aria-hidden="true">→</span>
    </a>
  </div>
</section>
```

---

### Section 3: Bento Grid Layout

Bento grids break monotony through asymmetric span proportions (`lg:row-span-2`, `lg:col-span-2`) with every module individually housed in a double frame.

```html
<section id="services" class="mx-auto max-w-7xl px-5 py-20 sm:py-28">
  <header class="mx-auto max-w-2xl text-center">
    <h2
      class="font-extrabold tracking-[-0.03em] text-[var(--foreground)] text-3xl sm:text-4xl"
    >
      Everything your product needs to ship.
    </h2>
    <p class="mt-3 text-sm text-[var(--muted-foreground)] sm:text-base">
      Design, engineering, and motion from one small multidisciplinary team.
    </p>
  </header>

  <!-- Bento Grid Container -->
  <div
    class="mt-14 grid grid-cols-1 gap-5 lg:grid-cols-3 lg:grid-rows-[320px_320px]"
  >
    <!-- Tile 1: Tall Feature Card (Row Span 2) -->
    <div
      class="rounded-[1.35rem] border border-[var(--border)] bg-[var(--surface-muted)] p-[3px] lg:row-span-2
      [box-shadow:0_0_0_1px_rgba(0,0,0,.03),0_2px_4px_rgba(0,0,0,.05),0_12px_24px_rgba(0,0,0,.05)]
      dark:border-white/[0.075] dark:bg-[#030304] dark:[box-shadow:0_0_0_1px_rgba(255,255,255,.06),0_1px_2px_rgba(0,0,0,.6),0_24px_48px_-24px_rgba(0,0,0,.7)]"
    >
      <div
        class="relative flex h-full flex-col justify-between overflow-hidden rounded-[1.12rem] border border-[var(--border)] bg-[var(--double-frame-inner)] p-7 dark:border-white/[0.065]"
      >
        <!-- Specular Hairline -->
        <div
          aria-hidden="true"
          class="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,var(--border-strong),transparent)]"
        ></div>
        <div>
          <span
            class="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]"
            >Foundations</span
          >
          <h3
            class="mt-2 text-xl font-bold tracking-tight text-[var(--foreground)]"
          >
            Design Systems
          </h3>
          <p
            class="mt-2 text-xs leading-relaxed text-[var(--muted-foreground)]"
          >
            Scalable tokens, component architectures, and responsive primitives.
          </p>
        </div>
        <!-- Mockup Display Area -->
        <div
          class="mt-6 flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)]/50 p-4 flex items-center justify-center"
        >
          <div class="text-xs text-[var(--muted-foreground)] font-mono">
            Interactive Component Canvas
          </div>
        </div>
      </div>
    </div>

    <!-- Tile 2: Wide Card (Col Span 2) -->
    <div
      class="rounded-[1.35rem] border border-[var(--border)] bg-[var(--surface-muted)] p-[3px] lg:col-span-2
      [box-shadow:0_0_0_1px_rgba(0,0,0,.03),0_2px_4px_rgba(0,0,0,.05),0_12px_24px_rgba(0,0,0,.05)]
      dark:border-white/[0.075] dark:bg-[#030304] dark:[box-shadow:0_0_0_1px_rgba(255,255,255,.06),0_1px_2px_rgba(0,0,0,.6),0_24px_48px_-24px_rgba(0,0,0,.7)]"
    >
      <div
        class="relative flex h-full flex-col justify-between overflow-hidden rounded-[1.12rem] border border-[var(--border)] bg-[var(--double-frame-inner)] p-7 dark:border-white/[0.065]"
      >
        <div
          aria-hidden="true"
          class="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,var(--border-strong),transparent)]"
        ></div>
        <div>
          <span
            class="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]"
            >Engineering</span
          >
          <h3
            class="mt-2 text-xl font-bold tracking-tight text-[var(--foreground)]"
          >
            Next.js & Motion Delivery
          </h3>
          <p
            class="mt-2 text-xs leading-relaxed text-[var(--muted-foreground)]"
          >
            Production-ready code built with fluid transitions and zero bundle
            bloat.
          </p>
        </div>
      </div>
    </div>

    <!-- Tile 3 & 4: Standard Equal Bento Tiles -->
    <div
      class="rounded-[1.35rem] border border-[var(--border)] bg-[var(--surface-muted)] p-[3px]
      [box-shadow:0_0_0_1px_rgba(0,0,0,.03),0_2px_4px_rgba(0,0,0,.05),0_12px_24px_rgba(0,0,0,.05)]
      dark:border-white/[0.075] dark:bg-[#030304] dark:[box-shadow:0_0_0_1px_rgba(255,255,255,.06),0_1px_2px_rgba(0,0,0,.6),0_24px_48px_-24px_rgba(0,0,0,.7)]"
    >
      <div
        class="relative flex h-full flex-col justify-between overflow-hidden rounded-[1.12rem] border border-[var(--border)] bg-[var(--double-frame-inner)] p-7 dark:border-white/[0.065]"
      >
        <div
          aria-hidden="true"
          class="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,var(--border-strong),transparent)]"
        ></div>
        <h3 class="text-lg font-bold tracking-tight text-[var(--foreground)]">
          High Conversion
        </h3>
        <p class="mt-1 text-xs text-[var(--muted-foreground)]">
          Landing pages structured for measurable user action.
        </p>
      </div>
    </div>

    <div
      class="rounded-[1.35rem] border border-[var(--border)] bg-[var(--surface-muted)] p-[3px]
      [box-shadow:0_0_0_1px_rgba(0,0,0,.03),0_2px_4px_rgba(0,0,0,.05),0_12px_24px_rgba(0,0,0,.05)]
      dark:border-white/[0.075] dark:bg-[#030304] dark:[box-shadow:0_0_0_1px_rgba(255,255,255,.06),0_1px_2px_rgba(0,0,0,.6),0_24px_48px_-24px_rgba(0,0,0,.7)]"
    >
      <div
        class="relative flex h-full flex-col justify-between overflow-hidden rounded-[1.12rem] border border-[var(--border)] bg-[var(--double-frame-inner)] p-7 dark:border-white/[0.065]"
      >
        <div
          aria-hidden="true"
          class="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,var(--border-strong),transparent)]"
        ></div>
        <h3 class="text-lg font-bold tracking-tight text-[var(--foreground)]">
          Sub-Second Speed
        </h3>
        <p class="mt-1 text-xs text-[var(--muted-foreground)]">
          Optimized for flawless Core Web Vitals and SEO performance.
        </p>
      </div>
    </div>
  </div>
</section>
```

---

### Section 4: Encapsulated Feature Frame ("Reasons you will love us")

Rather than distributing features across the loose background, the entire 6-card feature matrix is bound inside a single massive double-frame chassis with centered headline and anchored bottom CTA.

```html
<section class="mx-auto max-w-6xl px-5 py-16 sm:py-24">
  <!-- Master Outer Chassis -->
  <div
    class="rounded-[1.35rem] border border-[var(--border)] bg-[var(--surface-muted)] p-[3px]
    [box-shadow:0_0_0_1px_rgba(0,0,0,.03),0_2px_4px_rgba(0,0,0,.05),0_12px_24px_rgba(0,0,0,.05)]
    dark:border-white/[0.075] dark:bg-[#030304] dark:[box-shadow:0_0_0_1px_rgba(255,255,255,.06),0_1px_2px_rgba(0,0,0,.6),0_24px_48px_-24px_rgba(0,0,0,.7)]"
  >
    <div
      class="relative overflow-hidden rounded-[1.12rem] border border-[var(--border)] bg-[var(--double-frame-inner)] 
      px-6 py-16 sm:px-12 sm:py-20 md:px-16 md:py-24 dark:border-white/[0.065]"
    >
      <!-- Top Radial Ambient Specular Glow -->
      <div
        aria-hidden="true"
        class="pointer-events-none absolute left-1/2 top-0 z-[1] h-10 w-72 -translate-x-1/2 
        bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,.18),transparent_70%)] blur-lg dark:bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,.09),transparent_70%)]"
      ></div>

      <!-- Top Specular Line -->
      <div
        aria-hidden="true"
        class="pointer-events-none absolute inset-x-0 top-0 z-[2] h-px 
        bg-[linear-gradient(90deg,transparent,var(--border-strong),transparent)] dark:bg-[linear-gradient(90deg,transparent,rgba(255,255,255,.2),transparent)]"
      ></div>

      <!-- Container Header -->
      <div class="relative z-10 mx-auto max-w-2xl text-center">
        <h2
          class="font-extrabold tracking-[-0.035em] text-[var(--foreground)] text-3xl sm:text-4xl"
        >
          Reasons <span class="text-[var(--accent)]">you will love us.</span>
        </h2>
        <p class="mt-3 text-sm text-[var(--muted-foreground)] sm:text-base">
          Once you try our studio workflow, you'll never go anywhere else for
          design. Seriously.
        </p>
      </div>

      <!-- 6-Item Feature Grid (2 rows x 3 columns) -->
      <div
        class="relative z-10 mt-16 grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-3 sm:gap-12"
      >
        <div>
          <h4 class="text-base font-semibold text-[var(--foreground)]">
            Focused Design Plan
          </h4>
          <p
            class="mt-2 text-xs leading-relaxed text-[var(--muted-foreground)]"
          >
            Start with a clear page plan, visual direction, and priority list.
          </p>
        </div>
        <div>
          <h4 class="text-base font-semibold text-[var(--foreground)]">
            Lightning Fast Delivery
          </h4>
          <p
            class="mt-2 text-xs leading-relaxed text-[var(--muted-foreground)]"
          >
            See your first designs within days and go live soon after.
          </p>
        </div>
        <div>
          <h4 class="text-base font-semibold text-[var(--foreground)]">
            Fixed Project Price
          </h4>
          <p
            class="mt-2 text-xs leading-relaxed text-[var(--muted-foreground)]"
          >
            No surprises. One fixed price agreed before any work starts.
          </p>
        </div>
        <div>
          <h4 class="text-base font-semibold text-[var(--foreground)]">
            Design That Converts
          </h4>
          <p
            class="mt-2 text-xs leading-relaxed text-[var(--muted-foreground)]"
          >
            Pages engineered to earn trust and turn visitors into buyers.
          </p>
        </div>
        <div>
          <h4 class="text-base font-semibold text-[var(--foreground)]">
            Refinement Rounds
          </h4>
          <p
            class="mt-2 text-xs leading-relaxed text-[var(--muted-foreground)]"
          >
            Polish layouts and micro-details through included revision rounds.
          </p>
        </div>
        <div>
          <h4 class="text-base font-semibold text-[var(--foreground)]">
            Unique & All Yours
          </h4>
          <p
            class="mt-2 text-xs leading-relaxed text-[var(--muted-foreground)]"
          >
            Every design is custom-crafted for your brand; you own 100% of it.
          </p>
        </div>
      </div>

      <!-- Bottom Anchored CTA Button -->
      <div class="relative z-10 mt-16 flex justify-center">
        <a
          href="#contact"
          class="inline-flex items-center gap-2 rounded-xl bg-[var(--cta-bg)] px-6 py-3 text-xs font-semibold text-[var(--cta-fg)] shadow-[var(--cta-shadow)] transition-all hover:scale-[1.02] active:scale-[0.98]"
        >
          <span>Book a call 🧑‍🦰</span>
        </a>
      </div>
    </div>
  </div>
</section>
```

---

### Section 5: Tiered Pricing Matrix

Pricing cards feature outer concentric shells with a 6px inner margin (`m-1.5`) enclosing clean inner cards.

```html
<section id="pricing" class="mx-auto max-w-7xl px-5 py-20 sm:py-28">
  <header class="mx-auto max-w-2xl text-center">
    <h2
      class="font-extrabold tracking-[-0.035em] text-[var(--foreground)] text-3xl sm:text-4xl"
    >
      Simple pricing for <span class="text-[var(--accent)]">every stage.</span>
    </h2>
    <p class="mt-3 text-sm text-[var(--muted-foreground)] sm:text-base">
      Fixed scope, fixed price. No hourly billing, no surprises, just premium
      delivery.
    </p>
  </header>

  <div class="mt-14 grid grid-cols-1 gap-6 lg:grid-cols-3 lg:items-stretch">
    <!-- Pricing Card -->
    <article class="relative flex h-full flex-col">
      <!-- Outer Concentric Shell -->
      <div
        class="flex h-full flex-col overflow-hidden rounded-2xl ring-1 ring-[var(--border)] bg-[var(--surface-muted)] dark:bg-black dark:ring-neutral-800/60"
      >
        <!-- Inner Lifted Card with 6px (m-1.5) channel -->
        <div
          class="relative m-1.5 flex flex-1 flex-col justify-between overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-7"
        >
          <div>
            <h3
              class="text-lg font-bold tracking-tight text-[var(--foreground)]"
            >
              Launch Tier
            </h3>
            <p
              class="mt-1 text-xs leading-relaxed text-[var(--muted-foreground)]"
            >
              For founders and creators launching a flagship single page.
            </p>
            <div
              class="mt-6 flex items-baseline gap-1 text-[var(--foreground)]"
            >
              <span class="text-3xl font-extrabold tracking-tight">$3,490</span>
              <span class="text-xs text-[var(--muted-foreground)]"
                >/ fixed</span
              >
            </div>
            <!-- Feature Checklist -->
            <ul
              class="mt-6 space-y-2.5 border-t border-[var(--border)] pt-6 text-xs text-[var(--foreground)]"
            >
              <li class="flex items-center gap-2">
                <span class="text-[var(--accent)] font-bold">✓</span> Next.js
                delivery & motion
              </li>
              <li class="flex items-center gap-2">
                <span class="text-[var(--accent)] font-bold">✓</span> 7-day
                turnaround
              </li>
              <li class="flex items-center gap-2">
                <span class="text-[var(--accent)] font-bold">✓</span> Full
                responsive design
              </li>
            </ul>
          </div>
          <!-- Card Action Button -->
          <div class="mt-8">
            <a
              href="#contact"
              class="block w-full text-center rounded-lg bg-[var(--cta-bg)] py-2.5 text-xs font-semibold text-[var(--cta-fg)] shadow-[var(--cta-shadow)]"
            >
              Get Started
            </a>
          </div>
        </div>
      </div>
    </article>
  </div>
</section>
```

---

### Section 6: Micro-Beveled FAQ Grid

Each FAQ item uses an inset-highlighted gradient icon tile with a 10px radius and razor-sharp specular stroke.

```html
<section id="faqs" class="mx-auto max-w-5xl px-5 py-20 sm:py-28">
  <header class="mx-auto max-w-2xl text-center">
    <h2
      class="font-extrabold tracking-[-0.03em] text-[var(--foreground)] text-3xl sm:text-4xl"
    >
      Frequently Asked <span class="text-[var(--accent)]">Questions</span>
    </h2>
    <p class="mt-3 text-sm text-[var(--muted-foreground)]">
      The honest answers to what most teams ask before we start.
    </p>
  </header>

  <dl
    class="mt-14 grid grid-cols-1 gap-8 sm:grid-cols-2 sm:gap-x-12 sm:gap-y-12"
  >
    <!-- FAQ Item -->
    <div class="flex items-start gap-4">
      <!-- Inset Beveled Accent Icon Tile (size-9 = 36px) -->
      <span
        class="relative inline-flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-[10px] 
        text-white bg-gradient-to-b from-[var(--accent)] to-neutral-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]"
      >
        <!-- Top Hairline Inset -->
        <span
          class="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/50 to-transparent"
        ></span>
        <span class="text-xs font-bold">?</span>
      </span>
      <div>
        <dt
          class="text-sm font-semibold tracking-tight text-[var(--foreground)]"
        >
          How long does a website take?
        </dt>
        <dd
          class="mt-1.5 text-xs leading-relaxed text-[var(--muted-foreground)]"
        >
          Most landing pages ship in 5 to 10 business days from kickoff to final
          signoff.
        </dd>
      </div>
    </div>
  </dl>
</section>
```

---

### Section 7: Doblique Dual-Layer Tool Cards (`layer-outer` / `layer-inner`)

The Doblique architecture uses an outer utility card wrapper with `padding: 6px` and `border-radius: 18px`, holding an inner content surface with `border-radius: 12px` and an anchored action footer separated by a hairline divider.

```html
<div
  class="group relative flex h-full flex-col rounded-[18px] bg-[var(--layer-outer)] p-1.5 
  shadow-[0_0_0_1px_var(--layer-outer-ring)] transition-all hover:shadow-[0_0_0_1px_var(--border-strong),0_4px_12px_rgba(0,0,0,0.06)]"
>
  <!-- Inner Surface (Concentric 12px) -->
  <div
    class="flex flex-1 flex-col justify-between rounded-[12px] bg-[var(--layer-inner)] p-5 
    shadow-[0_0_0_1px_var(--layer-inner-ring),var(--layer-inner-shadow)]"
  >
    <div>
      <!-- Tool Icon Tile -->
      <div
        class="flex size-11 items-center justify-center rounded-xl bg-[var(--surface-muted)] text-[var(--foreground)]"
      >
        <svg
          class="size-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
          />
        </svg>
      </div>
      <h3
        class="mt-4 text-base font-semibold tracking-tight text-[var(--foreground)]"
      >
        Compress Image
      </h3>
      <p class="mt-1 text-xs leading-relaxed text-[var(--muted-foreground)]">
        Shrink JPG, PNG, and WebP files to any target size in KB without quality
        loss.
      </p>
    </div>

    <!-- Bottom Action Row with Divider Hairline -->
    <div
      class="mt-6 flex items-center justify-between border-t border-[var(--border)] pt-3 text-xs font-semibold text-[var(--foreground)]"
    >
      <span>Open tool</span>
      <span
        class="transition-transform group-hover:translate-x-1"
        aria-hidden="true"
        >→</span
      >
    </div>
  </div>
</div>
```

---

### Section 8: Floating Bottom Dock / Viewport Controls

A fixed dock pinned to the bottom of the viewport with segmented controls, live status pulse dots, and double-ring borders.

```html
<aside
  class="pointer-events-none fixed bottom-4 left-1/2 z-50 -translate-x-1/2"
>
  <div
    class="pointer-events-auto rounded-full border border-[var(--border)] bg-[var(--surface)]/80 p-1.5 shadow-lg backdrop-blur-xl dark:border-white/10 dark:bg-black/75"
  >
    <div class="flex items-center gap-1.5 text-xs">
      <button
        type="button"
        class="flex items-center gap-2 rounded-full bg-[var(--surface-muted)] px-3 py-1 font-semibold text-[var(--foreground)]"
      >
        <span
          class="size-1.5 rounded-full bg-[var(--accent)] animate-pulse"
        ></span>
        <span>Studio</span>
      </button>
      <button
        type="button"
        class="rounded-full px-3 py-1 text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
      >
        Work
      </button>
      <button
        type="button"
        class="rounded-full px-3 py-1 text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
      >
        Pricing
      </button>
    </div>
  </div>
</aside>
```

---

## 10. The Master Execution Checklist

When authoring any page, card, or section following this craft system, check off every item:

- [ ] **Concentric Radius Match:** Did you subtract padding from outer radius for inner radius? ($R_{\text{inner}} = R_{\text{outer}} - P$)
- [ ] **Top Specular Hairline:** Does every card and double-frame contain an absolute `h-px` gradient hairline at `top-0`?
- [ ] **Custom Cubic-Bezier Transitions:** Are all interactive hover and active states using `cubic-bezier(.23, 1, .32, 1)`?
- [ ] **5-Layer Hover Physics:** Does the card hover simultaneously brighten the border, brighten the top hairline, expand drop shadow, translate Y (`-2px`), and glide the action arrow (`translate-x-1`)?
- [ ] **Analog Film Grain:** Is the SVG fractal noise overlay present on dark canvas backdrops at `3.5%` - `5.5%` opacity?
- [ ] **Beveled Icon Tiles:** Do icon containers feature an inset top catchlight (`shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]`) with `1.5px` rounded stroke geometry?
- [ ] **Color-Mix Adaptive Tints:** Are hover states using `color-mix(in srgb, var(--foreground) 4%, transparent)` rather than arbitrary hex fills?
- [ ] **Tactile Active Depression:** Do primary CTA buttons depress on click (`active:scale-[0.98]`) with an inset depression shadow?
- [ ] **Decoupled Islands:** Are floating headers and bottom docks wrapped in `pointer-events-none` with `pointer-events-auto` inner elements?
- [ ] **Negative Display Tracking:** Are display headings tracked at `-0.03em` to `-0.05em`?
- [ ] **Theme Agnostic:** Does switching the single `--accent` variable seamlessly re-theme the entire system without breaking contrast?
