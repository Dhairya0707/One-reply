# Align landing-page quota, reset cadence, and tier copy with locked entitlements

Written against: `35a3258020dc15e50642a1541affb316a45011ad` (working tree with Pass 1 `apps/web` changes)

## Evidence chain

- Surface: `apps/web/src/app/page.tsx` (`/`), specifically `apps/web/src/components/HeroSection.tsx`, `apps/web/src/components/PricingSection.tsx`, `apps/web/src/components/FaqSection.tsx`, and `apps/web/src/components/CtaBanner.tsx`
- Problem: Public landing page copy states `25 free replies/mo` (`HeroSection.tsx:56`), `25 replies per month` / `500 replies per month` + `Saved history and search` / `Unlimited replies` + `Custom model tuning` (`PricingSection.tsx:39,54,71,74,93`), `25 replies every month` (`FaqSection.tsx:34`), and `25 free replies every month` (`CtaBanner.tsx:27`), contradicting the daily UTC allowances (`20/day` Free, `500/day` Creator), absence of saved-history persistence, and non-unlimited Legend tier definition.
- Design evidence:
  - `docs/working/website.md` (`Status: LOCKED FOR INITIAL LAUNCH`, lines 438–456): requires keeping displayed pricing consistent with actual subscription entitlements, forbids advertising unimplemented features as available, and scopes `Legend` to future possibilities (`Higher generation limits`, `Multiple personal voice profiles`, `Advanced personalization`, `Premium model access`) rather than unlimited replies.
  - `docs/working/website-redesign-blueprint.md` (lines 24–27, 153, 157, 161): defines Free as `20 daily drafts` / `20 reply drafts per day (resets midnight UTC)`, Creator as `500 drafts/day` with `full Voice Studio profile synthesis & custom rules` and `1-tap draft refinements`, and prohibits `"Unlimited"` claims.
  - `docs/ui/wensity-ui-copy.md` (lines 17–54): plain, verifiable sentence-case facts with no AI filler.
- Owner: `apps/web/src/components/HeroSection.tsx`, `apps/web/src/components/PricingSection.tsx`, `apps/web/src/components/FaqSection.tsx`, and `apps/web/src/components/CtaBanner.tsx` (entitlements enforced by `apps/api/src/routes/usage.ts` and `apps/api/src/routes/generate.ts`)
- Scope and affected surfaces: Landing page `/` components listed above. Sibling surfaces `apps/web/src/app/terms/page.tsx:37` and `apps/web/src/app/dashboard/page.tsx:78,313,426,723,749` currently repeat the same `25`/`monthly`/`saved history` copy and are flagged under `Scope` for verification or follow-up.
- Uncertainty: None — `apps/api/src/routes/usage.ts:12-14,47` and `apps/api/src/routes/generate.ts:59-61` confirm `FREE_DAILY_LIMIT` defaults to `20` and `PRO_DAILY_LIMIT` defaults to `500` resetting daily in UTC (`${todayUtc}T23:59:59Z`), and `apps/api/src/database/schema.sql` contains no reply-history table.

## Design decision

Update all quota numbers, reset cadences, and tier feature lists across `/` so every user-facing claim matches the live daily UTC backend limits (`20/day` Free, `500/day` Creator) and the locked launch tier definitions (`Free`, `Creator` at `$4.99/month`, `Legend` as `Coming Soon` with no `"Unlimited"` or unbuilt `"Saved history and search"` promises).

## Reuse

- `apps/web/src/components/PricingSection.tsx` (`PLANS: PlanTier[]` array and Wensity `Card` / `Badge` / `Button` composition)
- `apps/web/src/components/FaqSection.tsx` (`FAQS` constant and Wensity `Accordion` composition)
- Exemplar: `docs/working/website-redesign-blueprint.md` lines 148–162 (locked tier copy)

## Changes

1. `apps/web/src/components/HeroSection.tsx`
   - Change: On line 56, replace `25 free replies/mo` with `20 free replies/day`.
   - Preserve: All other hero copy, layout, CTAs (`Add to Chrome`, `See it work`), and `Kbd` (`⌘`, `↵`) shortcut hint.
   - Verify: Hero trust strip reads `20 free replies/day · No auto-posting · Draft with ⌘ + ↵`.
2. `apps/web/src/components/PricingSection.tsx`
   - Change:
     - In `PLANS` (`free`, lines 38–43): replace `"25 replies per month"` with `"20 reply drafts per day (resets midnight UTC)"`, and align features to implemented capabilities (`"Chrome side panel with thread context"`, `"Deterministic anti-AI linter"`, `"Basic tone and length presets"`).
     - In `PLANS` (`creator`, lines 53–58): replace `"500 replies per month"` with `"500 reply drafts per day"` and replace `"Saved history and search"` with `"1-tap draft refinements"`, keeping `"Custom Voice Studio profile"` and `"Priority support"`.
     - In `PLANS` (`legend`, lines 70–75): replace `"Unlimited replies"` and `"Custom model tuning"` with future possibilities from `docs/working/website.md` lines 442–445 (`"Higher generation limits"`, `"Multiple personal voice profiles"`, `"Advanced personalization"`, `"Premium model access"`), keeping `price: "Coming Soon"`, `ctaLabel: "Coming soon"`, and `disabled: true`.
     - In the section subcopy (line 93): replace `"Start free with 25 replies a month. Upgrade to Creator whenever you want custom Voice Studio rules and full history."` with `"Start free with 20 replies a day. Upgrade to Creator whenever you want higher daily limits and custom Voice Studio rules."`.
   - Preserve: Concentric `.craft-frame` (`frame-card` / `frame-master`), `Card` anatomy, `$0` / `$4.99` / `Coming Soon` pricing structure, `Creator` `Most popular` badge, and disabled `Legend` CTA.
   - Verify: Rendered cards show daily allowances (`20`/`day`, `500`/`day`), no `"Unlimited"` or `"Saved history"` claims, and monthly-only `$4.99/month` billing.
3. `apps/web/src/components/FaqSection.tsx`
   - Change: On line 34 (`pricing` FAQ item), replace `"25 replies every month with tone and length presets, no credit card required."` with `"20 reply drafts every day (resetting at midnight UTC) with tone and length presets, no credit card required."`.
   - Preserve: All other FAQ items, `Accordion` structure, and `defaultValue="voice"`.
   - Verify: Expanding `What is included in the Free plan?` displays `20 reply drafts every day (resetting at midnight UTC) with tone and length presets, no credit card required.`.
4. `apps/web/src/components/CtaBanner.tsx`
   - Change: On line 27, replace `"Install the Chrome Side Panel, connect your Voice Studio profile, and start with 25 free replies every month."` with `"Install the Chrome Side Panel, connect your Voice Studio profile, and start with 20 free replies every day."`.
   - Preserve: `.craft-frame.frame-master` shell, horizon glow, heading, and both CTA buttons.
   - Verify: Closing CTA banner reads `20 free replies every day`.

## Scope

- Inherit: All visitors to `/` (`apps/web/src/app/page.tsx`).
- Verify: Check sibling routes `apps/web/src/app/terms/page.tsx:37` (`25 replies per month` / `500 replies per month`) and `apps/web/src/app/dashboard/page.tsx:78,313,426,723,749` (`25`, `billing cycle`, `replies per month`, `saved history`) — update them in a dedicated follow-up or confirm with the user before widening scope outside `/`.
- Exclude: Changing backend quota enforcement in `apps/api/src/routes/usage.ts` or `apps/api/src/routes/generate.ts`, enabling Legend checkout, or adding annual billing/trial copy.

## Validation

- Product: A visitor reading `/`'s hero, pricing table, FAQ, and closing CTA sees consistent `20/day` (Free) and `500/day` (Creator) allowances and zero unimplemented feature promises.
- Interface: Inspect `/` at `320px`, `768px`, and `1440px` in both `dark` and `light` themes to ensure card line wrapping stays balanced across the 3-column `PricingSection` grid.
- System: Confirm no occurrence of `25 replies`, `replies per month`, `Unlimited replies`, or `Saved history` remains in `HeroSection.tsx`, `PricingSection.tsx`, `FaqSection.tsx`, or `CtaBanner.tsx`.
- Repository: `cd apps/web && pnpm exec tsc --noEmit && pnpm build` → exits `0` with all routes compiled cleanly.

## Stop conditions

- Stop if product intent has changed to switch backend quotas from daily (`20/day`, `500/day`) to monthly (`25/mo`, `500/mo`), in which case `apps/api` and `docs/working/website.md` / `website-redesign-blueprint.md` would need updating instead.
- Stop if the user wants `/terms` and `/dashboard` updated in the same commit rather than separately.

## Design documentation

- After acceptance and validation: Record in `docs/working/website-redesign-blueprint.md` (§8B or a completed Pass 2 note) that `/` quota and tier copy was reconciled to `20/day` Free, `500/day` Creator, and locked Legend future possibilities; note `/terms` and `/dashboard` parity status if left as a separate task.
