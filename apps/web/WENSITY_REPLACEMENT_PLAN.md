# Wensity UI Replacement Plan — OneReply Web App

**Goal:** Replace custom-built UI components with Wensity free primitives where possible, standardizing the web app on Wensity UI.

**Status:** Planned — not yet executed  
**Branch:** `expriement/ui`  
**MCP:** `wensity` (not yet authenticated; free primitives usable without auth)

---

## 1. Wensity primitives to install (free, no auth required)

| Primitive | Slug | Install command | Used to replace |
|-----------|------|-----------------|-----------------|
| Navigation Menu | `navigation-menu` | `npx wensity@latest add navigation-menu` | `Navbar.tsx` |
| Tabs | `tabs` | `npx wensity@latest add tabs` | HeroShowcase pills, Dashboard seg-btn tabs |
| Card | `card` | `npx wensity@latest add card` | BentoGrid, ComparisonSection, PricingSection, Dashboard cards |
| Button | `button` | `npx wensity@latest add button` | Custom button styling across app |
| Toggle | `toggle` | `npx wensity@latest add toggle` | Segmented control pills |
| Skeleton | `skeleton` | `npx wensity@latest add skeleton` | Custom `ShimmeringSkeletonWrapper` (partial) |
| Spinner | `spinner` | `npx wensity@latest add spinner` | Loading states |
| Alert | `alert` | `npx wensity@latest add alert` | Status/info messages |

All are **free**, **no auth required**, and install source into `src/components/wensity/`.

Dependencies to watch: `@base-ui/react`, `@tabler/icons-react`, `framer-motion` — most are already installed (`framer-motion`, `@tabler/icons-react` are in package.json). `@base-ui/react` will need to be added.

---

## 2. Component-by-component replacement plan

### A. Navbar (`src/components/Navbar.tsx`)
**Current:** Custom flex-based nav with links, Clerk auth buttons, mobile hamburger dropdown — all hand-rolled CSS/Tailwind.

**Replace with:** Wensity `navigation-menu` primitive
- `NavigationMenu` as the root
- `NavigationMenuTrigger` for desktop links
- `NavigationMenuContent` + `NavigationMenuItem` for dropdowns
- `NavigationMenuTrigger` (mobile hamburger) + `NavigationMenuContent` for mobile menu
- Keep Clerk `SignedIn`/`SignedOut`/`UserButton`/`SignInButton` as-is (auth is not a Wensity concern)
- Keep the OneReply brand pill/logo custom (not a Wensity primitive)

**Why:** `navigation-menu` gives hover dropdowns, keyboard navigation, aria attributes, and mega-menu panels — all free.

### B. HeroShowcase (`src/components/HeroShowcase.tsx`)
**Current:** Custom segmented control pills for Style (Plain/Sharp/Expert) and Length (Short/Medium) — hand-rolled `seg-btn` CSS.

**Replace with:** Wensity `tabs` primitive (pill/segmented style) or `toggle` primitive
- Use `tabs` with `orientation="horizontal"` and segmented styling
- Keep the mode switcher (OneReply vs Generic) custom — it's a two-state toggle with distinct styling

**Why:** `tabs` gives arrow-key support, sliding indicator, aria-selected, and consistent styling.

### C. BentoGrid (`src/components/BentoGrid.tsx`)
**Current:** Four cards with custom `craft-frame`/`craft-inner` concentric borders, icons, stat chips, and feature lists.

**Replace with:** Wensity `card` primitive
- `Card` + `CardHeader` + `CardTitle` + `CardDescription` + `CardContent` + `CardFooter`
- Keep the `craft-frame` visual shell (the double-border aesthetic is a brand signature, not a component structure issue)
- Use `card` for the inner content structure (header/title/description/parts)

**Why:** `card` provides stat trends, media frames, feature link rows, and consistent card anatomy.

### D. ComparisonSection (`src/components/ComparisonSection.tsx`)
**Current:** Two custom cards (Generic AI vs OneReply) with `craft-frame` shells, icon headers, quoted text, feature lists, and result footers.

**Replace with:** Wensity `card` primitive
- One `Card` per side with `CardHeader`/`CardContent`/`CardFooter`
- Keep the rose/emerald accent coloring custom (brand semantic colors)

**Why:** `card` standardizes header/content/footer anatomy and gives stat/sparkline parts if needed later.

### E. PricingSection (`src/components/PricingSection.tsx`)
**Current:** Two tier cards (Free Forever, Pro Operator) with custom concentric frames, price displays, feature bullets, and CTAs.

**Replace with:** Wensity `card` primitive
- `Card` for each tier card
- `CardHeader` for tier name + badge, `CardContent` for price + description, `CardFooter` for CTA button

**Why:** `card` gives a consistent tier-card structure; keep the radiant gradient + "Most Popular" badge custom (brand signature).

### F. Dashboard page (`src/app/dashboard/page.tsx`)
**Current:** Custom seg-btn navigation tabs, custom card frames, `CopyButton` (Wensity ✅), `VoiceAuroraWave` (Wensity ✅), `TextShimmer` (Wensity ✅), custom toggle switches.

**Replace with:**
- Navigation tabs → Wensity `tabs` primitive
- Overview/Voice/Preferences cards → Wensity `card` primitive
- Style/Length/Approach segmented controls → Wensity `tabs` or `toggle`
- Feature toggles (checkboxes) → keep custom or Wensity `checkbox` (free)
- Save/status messages → Wensity `alert` primitive
- Loading spinners → Wensity `spinner` primitive

**Why:** Dashboard is the most component-dense page; biggest standardization win.

### G. MicroFAQ (`src/components/MicroFAQ.tsx`)
**Current:** Custom accordion with `craft-frame` cards, chevron toggle, expand/collapse.

**Replace with:** Keep as-is (no free Wensity accordion/FAQ primitive exists; FAQ sections are Pro blocks). Optionally wrap each FAQ item in Wensity `card` for consistent anatomy.

### H. BottomDock & Footer (`src/components/BottomDock.tsx`, `src/components/Footer.tsx`)
**Current:** Custom fixed dock and footer.

**Replace with:** Keep as-is — no direct Wensity primitive for bottom docks or footers (Footer sections are Pro blocks). These are brand-signature custom shells.

---

## 3. What stays custom (brand signature, not replaceable)

| Item | Reason |
|------|--------|
| `craft-frame` / `craft-inner` concentric double-border engine | Parth Sharma brand signature; defined in `globals.css` |
| `interactive-btn`, `.pill`, `.tile`, `.btn-primary`, `.seg`, `.keycap` | Brand button/tile/pill system |
| `AuroraShaderBackground` | WebGL shader background — no Wensity equivalent (free) |
| OneReply logo / brand pill | Brand identity |
| BottomDock, Footer | No free Wensity footer/dock primitive |
| MicroFAQ accordion | No free Wensity accordion primitive |

---

## 4. What's already Wensity (keep as-is)

| Component | File | Wensity primitive |
|-----------|------|-------------------|
| `TextShimmer` | `src/components/wensity/text-shimmer.tsx` | ✅ Already Wensity |
| `VoiceAuroraWave` | `src/components/wensity/voice-aurora-wave.tsx` | ✅ Already Wensity |
| `CopyButton` | `src/components/wensity/copy-button.tsx` | ✅ Already Wensity |
| `ShimmeringSkeletonWrapper` / `SkeletonBox` | `src/components/wensity/shimmering-skeleton-wrapper.tsx` | ✅ Already Wensity (custom wrapper) |
| `AnimatedTabs` | `src/components/wensity/animated-tabs.tsx` | ✅ Already Wensity (installed, unused) |
| `CoolButton` | `src/components/wensity/cool-button.tsx` | ✅ Already Wensity (installed, unused) |
| `MultiSelectTokenPills` | `src/components/wensity/multi-select-token-pills.tsx` | ✅ Already Wensity (installed, unused) |

---

## 5. Installation order & dependencies

1. Install `@base-ui/react` (required by button, tabs, navigation-menu, card, toggle, checkbox)
2. Install `navigation-menu` → replace Navbar
3. Install `tabs` → replace HeroShowcase pills, Dashboard tabs
4. Install `card` → replace BentoGrid, ComparisonSection, PricingSection, Dashboard cards
5. Install `button` → standardize button styling
6. Install `toggle` → segmented controls
7. Install `spinner`, `alert` → loading/status states
8. Install `skeleton` → optional skeleton replacement

---

## 6. Verification checklist

After each replacement:
- [ ] Component renders in light and dark mode
- [ ] Keyboard navigation works (tabs, arrow keys)
- [ ] No TypeScript errors
- [ ] `next build` passes
- [ ] Visual parity with previous design (brand colors preserved)

---

## 7. Notes

- `animated-tabs`, `cool-button`, and `multi-select-token-pills` are already installed but **unused** — consider wiring them up or removing after replacements.
- Wensity MCP is not authenticated; only free primitives can be installed. Pro blocks (comparison matrices, pricing sections, FAQ sections, footers) would require `npx wensity login`.
- The extension (`extension/`) is plain JS and out of scope for Wensity React primitive replacement.