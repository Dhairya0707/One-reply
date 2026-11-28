# Preserve `<Card interactive>` hover surface tint inside `.craft-inner`

Written against: `35a3258020dc15e50642a1541affb316a45011ad` (working tree with Pass 1 `apps/web` changes)

## Evidence chain

- Surface: `apps/web/src/components/CapabilitiesSection.tsx` (lines 33, 62, 96, 131) and `apps/web/src/components/PricingSection.tsx` (line 105), styled by `apps/web/src/app/globals.css` and `apps/web/src/components/wensity/card.tsx`
- Problem: In `CapabilitiesSection.tsx`, all four `<Card interactive>` tiles show no hover surface tinting because `.craft-inner` sets the unlayered `background: var(--inner-bg)` CSS shorthand, wiping out `background-image: linear-gradient(var(--surface-tint), var(--surface-tint))` from `[data-surface]` inside `@layer components`.
- Design evidence:
  - `docs/working/website-redesign-blueprint.md` line 64: specifies Wensity `Card` anatomy inside `.craft-frame > .craft-inner` across Capabilities, Pricing, and Dashboard.
  - `apps/web/src/components/wensity/card.tsx` lines 28–39: `Card` renders `data-surface="panel"` and, when `interactive` is true, applies `hover:[--surface-tint:var(--primitive-tint-hover)]`.
  - `apps/web/src/app/globals.css` lines 660–671 (`@layer components`): `[data-surface]` paints its surface and hover tint via `background-color: var(--surface-face)` and `background-image: linear-gradient(var(--surface-tint), var(--surface-tint))`.
  - `apps/web/src/app/globals.css` lines 165–173 (unlayered): `.craft-inner` sets `background: var(--inner-bg);` (shorthand) and `border: 1px solid var(--border);`, which overrides `@layer components` `[data-surface]`'s `background-image` to `none` and overrides `@layer utilities` `border-0 bg-transparent` on `<Card className="craft-inner ... border-0 bg-transparent shadow-none">`.
- Owner: `apps/web/src/app/globals.css` (`.craft-inner`)
- Scope and affected surfaces: All `.craft-inner` surfaces across `apps/web/src/`, specifically `<Card interactive className="craft-inner ...">` in `CapabilitiesSection.tsx` and non-interactive `<Card className="craft-inner ...">` in `PricingSection.tsx`, `apps/web/src/app/dashboard/page.tsx`, and `apps/web/src/app/onboarding/page.tsx`.
- Uncertainty: None — verified directly in `globals.css`, `card.tsx`, and all `.craft-inner` call sites.

## Design decision

Replace the `background: var(--inner-bg)` shorthand on `.craft-inner` with `background-color: var(--inner-bg)` in `apps/web/src/app/globals.css`. Setting `background-color` instead of the `background` shorthand keeps `.craft-inner`'s exact obsidian/alabaster inner fill and border geometry across every `.craft-frame > .craft-inner` consumer while allowing `[data-surface]`'s `background-image: linear-gradient(var(--surface-tint), var(--surface-tint))` hover tint to render on `<Card interactive>` in `CapabilitiesSection.tsx`.

## Reuse

- `apps/web/src/app/globals.css` (`.craft-inner`, `[data-surface]`, `--primitive-tint-hover`)
- `apps/web/src/components/wensity/card.tsx` (`Card` with `interactive` prop)
- Exemplar: `apps/web/src/components/CapabilitiesSection.tsx` lines 32–33

## Changes

1. `apps/web/src/app/globals.css`
   - Change: On line 168 inside `.craft-inner`, replace `background: var(--inner-bg);` with `background-color: var(--inner-bg);`.
   - Preserve: `.craft-inner`'s `border: 1px solid var(--border)`, `overflow: hidden`, `::before` `1px` top specular hairline, `.frame-master` / `.frame-card` / `.frame-nav` concentric corner radii, and `background-color` / `border-color` transitions.
   - Verify: Hovering any `<Card interactive className="craft-inner ...">` in `CapabilitiesSection.tsx` applies `[data-surface]`'s `background-image: linear-gradient(var(--primitive-tint-hover), var(--primitive-tint-hover))` over `var(--inner-bg)` in both dark (`html.dark`) and light (`html.light`) themes without altering non-interactive `.craft-inner` backgrounds.

## Scope

- Inherit: `CapabilitiesSection.tsx` (gains working `interactive` hover tint on all 4 cards), `PricingSection.tsx`, `dashboard/page.tsx`, `onboarding/page.tsx`, `ReplyStudioDemo.tsx`, `Navbar.tsx`, `CtaBanner.tsx`, `sign-in`, `sign-up`, `error.tsx`, `loading.tsx`, and `not-found.tsx`.
- Verify: Confirm `ReplyStudioDemo.tsx`, `PricingSection.tsx`, `Navbar.tsx`, `CtaBanner.tsx`, `dashboard/page.tsx`, and `onboarding/page.tsx` keep identical resting backgrounds and `1px` top specular catchlights in both dark and light modes.
- Exclude: Legacy unused components (`BentoGrid.tsx`, `ComparisonSection.tsx`, `HeroShowcase.tsx`, `SidepanelDigitalTwin.tsx`, `MicroFAQ.tsx`, `BottomDock.tsx`) and `extension/sidepanel.css`.

## Validation

- Product: Interactive capability cards on `/` give tactile hover surface feedback matching Wensity `Card` behavior while preserving OneReply's concentric double-border craft frame.
- Interface: Hover each of the 4 cards in `CapabilitiesSection.tsx` in both `dark` (`#07080b`) and `light` (`html.light`, `#f5f6f9`) modes at desktop widths (`>= 1024px`) and confirm `--surface-tint` becomes `var(--primitive-tint-hover)` and computed `background-image` is non-`none` on hover, returning to `transparent` on mouse leave.
- System: Inspect computed styles on `<Card interactive className="craft-inner ...">` to verify `.craft-inner` sets `background-color` only and no longer resets `background-image`.
- Repository: `cd apps/web && pnpm exec tsc --noEmit && pnpm build` → exits `0`.

## Stop conditions

- Stop if `.craft-inner` is intentionally given a custom `background-image` elsewhere in `apps/web/src/` that conflicts with `[data-surface]` (none found in current search).

## Design documentation

- After acceptance and validation: None required (aligns implementation with existing contract in `docs/working/website-redesign-blueprint.md` §2C / §3A).
