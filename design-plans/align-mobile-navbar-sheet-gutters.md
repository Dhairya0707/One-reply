# Align mobile `Navbar` `Sheet` drawer links and CTAs to sheet horizontal gutters

Written against: `35a3258020dc15e50642a1541affb316a45011ad` (working tree with Pass 1 `apps/web` changes)

## Evidence chain

- Surface: `apps/web/src/components/Navbar.tsx` lines 269–311 (mobile `Sheet` navigation drawer rendered below `md`)
- Problem: Inside the mobile `Sheet` drawer, `SheetHeader` has `px-5 py-4 sm:px-6 sm:py-5`, whereas `<nav className="flex flex-col gap-1 py-4">` (line 277) and the auth CTA container `<div className="mt-4 pt-4 border-t border-[var(--border)] flex flex-col gap-2.5">` (line 289) have no horizontal padding and are mounted directly inside `SheetContent` (which has zero horizontal padding). As a result, the nav link labels align at `12px` (`px-3`) instead of `20px`/`24px`, and the full-width `Sign in` / `Get started free` / `Open dashboard` buttons touch the `0px` outer edges of the drawer.
- Design evidence:
  - `docs/ui/wensity-layout.md` §4 ("Alignment — One start edge", lines 78–80): headings, paragraphs, buttons, and controls in a section must share the same starting line.
  - `apps/web/src/components/wensity/sheet.tsx` lines 191–207 & 229–274: `SheetContent` provides zero horizontal padding because `SheetHeader` (`px-5 py-4 sm:px-6 sm:py-5`), `SheetBody` (`min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5`), and `SheetFooter` (`px-5 py-4 sm:px-6`) own the horizontal drawer gutters.
- Owner: `apps/web/src/components/Navbar.tsx`
- Scope and affected surfaces: Mobile navigation drawer (`< md`, i.e., `< 768px`) across every route that renders `Navbar` (`/`, `/privacy`, `/terms`).
- Uncertainty: None — `Navbar.tsx` is the only consumer of `Sheet` in `apps/web/src/`.

## Design decision

Use Wensity's existing `SheetBody` primitive for the mobile `<nav>` container and apply matching `px-5 pb-5 sm:px-6` horizontal padding to the stacked auth CTA footer container (keeping `flex-col gap-2.5` rather than `SheetFooter`'s `sm:flex-row` so stacked full-width drawer buttons do not switch to a cramped horizontal row at `640px–767px`).

## Reuse

- `apps/web/src/components/wensity/sheet.tsx` (`SheetBody`, `SheetHeader`, `SheetContent`, `SheetTitle`)
- Exemplar: `apps/web/src/components/wensity/sheet.tsx` lines 229–258 (`SheetHeader` and `SheetBody` sharing `px-5 sm:px-6`)

## Changes

1. `apps/web/src/components/Navbar.tsx`
   - Change:
     - Import `SheetBody` from `@/components/wensity/sheet` alongside `Sheet`, `SheetContent`, `SheetHeader`, and `SheetTitle` (lines 31–36).
     - Wrap the `<nav className="flex flex-col gap-1 py-4">` container (lines 277–288) in `<SheetBody className="py-4">` (`<SheetBody className="py-4"><nav className="flex flex-col gap-1">...</nav></SheetBody>`), preserving `px-3` on each link so links align cleanly inside `SheetBody`'s `px-5 sm:px-6` horizontal gutter and scroll if viewport height is short.
     - On line 289, update the mobile CTA container from `className="mt-4 pt-4 border-t border-[var(--border)] flex flex-col gap-2.5"` to `className="px-5 py-4 sm:px-6 border-t border-[var(--border)] flex flex-col gap-2.5"`.
     - Remove redundant `pb-4 border-b border-[var(--border)]` override on `SheetHeader` only if `data-carve="bottom"` already separates it—keep `text-left` on `SheetHeader` and preserve `border-b border-[var(--border)]` so the existing hairline remains unchanged.
   - Preserve: `MOBILE_LINKS`, `SignedIn`/`SignedOut` CTA destinations, `setMobileOpen(false)` click handler, `w-[300px] sm:w-[340px]` drawer width, and desktop `NavigationMenu`.
   - Verify: Opening the mobile menu at `320px`, `390px`, and `640px` (`< 768px`) shows `SheetHeader`, `<nav>` link items, and stacked `Sign in` / `Get started free` (or `Open dashboard`) buttons sharing consistent `20px` (`px-5`) / `24px` (`sm:px-6`) left and right drawer gutters, with `SheetBody` scrolling cleanly if viewport height is short.

## Scope

- Inherit: Mobile drawer on `/`, `/privacy`, and `/terms` (all routes importing `Navbar`).
- Verify: Test both `SignedOut` (`Sign in` + `Get started free`) and `SignedIn` (`Open dashboard`) states at `320px`, `390px`, and `640px`, in both `dark` and `light` themes.
- Exclude: Desktop `Navbar` layout (`md:` and up) and `Sheet` primitive definitions in `apps/web/src/components/wensity/sheet.tsx`.

## Validation

- Product: Mobile visitors opening the navigation drawer see a balanced, inset menu with clear touchable buttons that do not clip against the drawer border.
- Interface: Check `Navbar` mobile `Sheet` at `320×568`, `390×844`, and `640×800` in dark and light mode; confirm zero horizontal overflow and uniform `20px`/`24px` horizontal gutters across header, nav links, and CTA footer.
- System: Confirm `Navbar.tsx` reuses `SheetBody` from `@/components/wensity/sheet` rather than duplicating scroll/gutter styles.
- Repository: `cd apps/web && pnpm exec tsc --noEmit && pnpm build` → exits `0`.

## Stop conditions

- Stop if `Navbar` mobile drawer links are changed to use `SheetFooter` or a different drawer width/layout pattern that changes the `px-5 sm:px-6` gutter contract in `sheet.tsx`.

## Design documentation

- After acceptance and validation: None required (implements `docs/ui/wensity-layout.md` §4 alignment and `sheet.tsx` gutter contract).
