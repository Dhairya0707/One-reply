---
version: alpha
name: Doblique
description: |
  Doblique's design system embraces a modern, minimalist aesthetic with a
  vibrant blue accent that conveys trust and technology. The visual language is
  clean and airy, characterized by generous whitespace, soft shadows, and a
  primary dark ink color (#121316) that anchors headings and critical actions.
  The hero sections feature luminous blue gradients with radial overlays that
  create a sense of depth and elevation while maintaining the "light as air"
  positioning. Interactive elements are refined and purposeful, avoiding clutter
  in favor of clarity. The overall atmosphere is approachable and
  professional—appropriate for a free, browser-based tool platform that
  prioritizes user confidence and ease of use.
source:
  url: "https://doblique.com/"
  pagesAnalyzed: 1
  extractedAt: 2026-10-24
  tokensMeasured: true
colors:
  primary: "#121316"
  link: "#122C48"
  canvas: "#FBFBFB"
  ink: "#121316"
  body: "#4D4D4D"
  hairline: "#E4E4E4"
  accent-1: "#0B6CC0"
  neutral-1: "#6E6E6E"
  neutral-2: "#0A0A0A"
  neutral-3: "#000000"
  neutral-4: "#D4D4D4"
typography:
  display-xxl:
    fontFamily: calSans
    fontSize: 176px
    fontWeight: 600
    lineHeight: 0.85
    letterSpacing: -7.04px
  display-xl:
    fontFamily: calSans
    fontSize: 72px
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: -1.8px
  heading-lg:
    fontFamily: calSans
    fontSize: 32px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: -0.32px
  heading-md:
    fontFamily: calSans
    fontSize: 30px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: -0.75px
  heading-sm:
    fontFamily: calSans
    fontSize: 24px
    fontWeight: 600
    lineHeight: 1.33
    letterSpacing: -0.6px
  heading-xs:
    fontFamily: calSans
    fontSize: 17px
    fontWeight: 600
    lineHeight: 1.41
    letterSpacing: 0px
  body-lg:
    fontFamily: calSans
    fontSize: 18px
    fontWeight: 450
    lineHeight: 1.56
    letterSpacing: 0px
  body-lg-loose:
    fontFamily: calSans
    fontSize: 18px
    fontWeight: 450
    lineHeight: 1.78
    letterSpacing: 0px
  body-md:
    fontFamily: calSans
    fontSize: 15px
    fontWeight: 450
    lineHeight: 1.6
    letterSpacing: 0px
  body-md-strong:
    fontFamily: calSans
    fontSize: 15px
    fontWeight: 500
    lineHeight: 1.5
    letterSpacing: 0px
  body-md-tight:
    fontFamily: calSans
    fontSize: 15px
    fontWeight: 500
    lineHeight: 1.35
    letterSpacing: 0px
  body-sm:
    fontFamily: calSans
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.43
    letterSpacing: 0px
  button:
    fontFamily: calSans
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.5
    letterSpacing: 0px
  label:
    fontFamily: calSans
    fontSize: 16px
    fontWeight: 450
    lineHeight: 1.5
    letterSpacing: 0px
  code:
    fontFamily: ui-monospace
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.33
    letterSpacing: 0px
rounded:
  none: 0px
  xs: 6px
  sm: 9px
  md: 10px
  lg: 12px
  xl: 18px
spacing:
  xxs: 4px
  xs: 8px
  sm: 12px
  md: 16px
  lg: 20px
  xl: 24px
  xxl: 28px
  xxxl: 32px
  section: 40px
  band: 48px
shadows:
  sm: "rgb(228, 228, 228) 0px 0px 0px 1px, rgba(0, 0, 0, 0.04) 0px 1px 2px 0px, rgba(0, 0, 0, 0.08) 0px 3px 10px -4px"
  md: "rgb(255, 255, 255) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.07) 0px -1px 0px 0px inset, rgba(0, 0, 0, 0.11) 0px 0px 0px 1px, rgba(0, 0, 0, 0.05) 0px 1px 2px 0px"
  lg: "rgba(255, 255, 255, 0.16) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.1) 0px -1px 0px 0px inset, rgba(0, 0, 0, 0.35) 0px 0px 0px 1px"
  xl: "rgb(228, 228, 228) 0px 1px 0px 0px"
elevationStrategy: layered-micro
themes:
  derived: dark # the other theme is the site's measured palette
  light:
    bg: "#FBFBFB"
    surface: "#F3F3F3"
    surfaceRaised: "#EAEAEA"
    text: "#121316"
    textMuted: "#4D4D4D"
    border: "#E4E4E4"
    accent: "#121316"
    accentFg: "#FFFFFF"
    focusRing: "#121316"
    elevation: shadow
  dark:
    bg: "#0E0E11"
    surface: "#1C1C1F"
    surfaceRaised: "#29292B"
    text: "#F6F6F6"
    textMuted: "#9E9E9F"
    border: "#353537"
    accent: "#787E90"
    accentFg: "#0B0B0C"
    focusRing: "#5B6170"
    elevation: "border+surface"
gradients:
  - context: section
    kind: mixed
    value: "radial-gradient(55% 65%, rgba(255, 255, 255, 0.32), rgba(0, 0, 0, 0) 70%), radial-gradient(70% 90% at 10% -10%, rgb(143, 203, 251), rgba(0, 0, 0, 0) 65%), radial-gradient(60% 70% at 100% 110%, rgba(143, 203, 251, 0.6), rgba(0, 0, 0, 0) 70%), linear-gradient(160deg, rgb(75, 168, 247), rgb(24, 144, 236))"
  - context: section
    kind: mixed
    value: "radial-gradient(55% 65%, rgba(255, 255, 255, 0.32), rgba(0, 0, 0, 0) 70%), radial-gradient(70% 90% at 90% -10%, rgb(143, 203, 251), rgba(0, 0, 0, 0) 65%), radial-gradient(60% 70% at 100% 110%, rgba(143, 203, 251, 0.6), rgba(0, 0, 0, 0) 70%), linear-gradient(160deg, rgb(75, 168, 247), rgb(24, 144, 236))"
  - context: section
    kind: mixed
    value: "radial-gradient(55% 65%, rgba(255, 255, 255, 0.32), rgba(0, 0, 0, 0) 70%), radial-gradient(70% 90% at 50% -10%, rgb(143, 203, 251), rgba(0, 0, 0, 0) 65%), radial-gradient(60% 70% at 100% 110%, rgba(143, 203, 251, 0.6), rgba(0, 0, 0, 0) 70%), linear-gradient(160deg, rgb(75, 168, 247), rgb(24, 144, 236))"
  - context: section
    kind: linear
    value: "linear-gradient(rgb(44, 46, 51), rgb(18, 19, 22))"
  - context: section
    kind: mixed
    value: "radial-gradient(60% 90% at 82% 50%, rgba(255, 255, 255, 0.07), rgba(0, 0, 0, 0) 70%), linear-gradient(rgb(17, 17, 20), rgb(9, 9, 10)), linear-gradient(rgba(255, 255, 255, 0.16), rgba(255, 255, 255, 0.05) 40%, rgba(255, 255, 255, 0.03))"
components:
  button-text:
    typography: "{typography.button}"
    textColor: "rgb(255, 255, 255)"
    height: 40px
    padding: "0px 16px 0px 16px"
    boxShadow: "rgba(255, 255, 255, 0.16) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.1) 0px -1px 0px 0px inset, rgba(0, 0, 0, 0.35) 0px 0px 0px 1px"
    rounded: "{rounded.md}"
  button-text-sm:
    typography: "{typography.body-md-strong}"
    textColor: "{colors.link}"
    height: 36px
    padding: "0px 12px 0px 12px"
    rounded: "{rounded.md}"
  button-icon:
    textColor: "{colors.ink}"
    height: 34px
    fontSize: 16px
    boxShadow: "rgb(255, 255, 255) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.07) 0px -1px 0px 0px inset, rgba(0, 0, 0, 0.11) 0px 0px 0px 1px, rgba(0, 0, 0, 0.05) 0px 1px 2px 0px"
    fontFamily: calSans
    fontWeight: 600
    lineHeight: 1.5
    rounded: "{rounded.sm}"
  card:
    typography: "{typography.label}"
    textColor: "{colors.ink}"
    padding: "6px 6px 6px 6px"
    boxShadow: "{colors.hairline} 0px 0px 0px 1px, rgba(0, 0, 0, 0.04) 0px 1px 2px 0px, rgba(0, 0, 0, 0.08) 0px 3px 10px -4px"
    rounded: "{rounded.xl}"
    backgroundColor: "rgb(255, 255, 255)"
  card-lg:
    typography: "{typography.label}"
    textColor: "{colors.ink}"
    padding: "56px 56px 32px 56px"
    boxShadow: "{colors.hairline} 0px 0px 0px 1px, rgba(18, 44, 72, 0.35) 0px 24px 48px -28px"
    rounded: 24px
    backgroundColor: "rgb(255, 255, 255)"
  badge-text:
    typography: "{typography.body-md-tight}"
    textColor: "{colors.body}"
    height: 32px
    padding: "5px 10px 5px 10px"
    rounded: "{rounded.sm}"
  navigation:
    typography: "{typography.label}"
    textColor: "{colors.ink}"
    height: 36px
  footer:
    typography: "{typography.label}"
    textColor: "{colors.ink}"
    padding: "96px 0px 32px 0px"
  link:
    typography: "{typography.label}"
    textColor: "{colors.ink}"
    padding: "6px 6px 6px 6px"
    boxShadow: "rgba(0, 0, 0, 0.07) 0px 0px 0px 1px"
    rounded: "{rounded.xl}"
    backgroundColor: "rgb(246, 246, 246)"
  link-sm:
    typography: "{typography.label}"
    textColor: "{colors.ink}"
    boxShadow: "rgba(255, 255, 255, 0.05) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.3) 0px 1px 2px 0px, rgba(0, 0, 0, 0.6) 0px 10px 24px -14px"
    rounded: "{rounded.lg}"
states:
  link-focus-visible:
    target: link
    state: focus-visible
    rounded: "{rounded.xs}"
  other-hover:
    target: other
    state: hover
    boxShadow: "rgba(255, 255, 255, 0.1) 0px 1px inset, rgba(0, 0, 0, 0.18) 0px -1px inset, rgba(0, 0, 0, 0.45) 0px 0px 0px 1px, rgba(0, 0, 0, 0.5) 0px 5px 14px -9px"
  other-active:
    target: other
    state: active
    boxShadow: "rgba(0, 0, 0, 0.2) 0px 2px 4px inset, rgba(0, 0, 0, 0.35) 0px 0px 0px 1px"
  input-disabled:
    target: input
    state: disabled
    opacity: 0.5
  input-focus-visible:
    target: input
    state: focus-visible
    outline: none
  input-hover:
    target: input
    state: hover
    opacity: 0.9
  other-focus-visible:
    target: other
    state: focus-visible
    outline: none
  link-hover:
    target: link
    state: hover
    opacity: 1
  card-hover:
    target: card
    state: hover
    opacity: 1
  other-disabled:
    target: other
    state: disabled
    opacity: 0.25
  badge-hover:
    target: badge
    state: hover
    filter: "brightness(1.06)"
breakpoints:
  - width: 375
    containerWidth: 365
    gridColumns: 2
    navLinksVisible: 15
    menuToggleVisible: true
    headingPx: 44
    bodyPx: 16
    sectionPaddingX: 20
  - width: 768
    containerWidth: 758
    gridColumns: 3
    navLinksVisible: 15
    menuToggleVisible: true
    headingPx: 60
    bodyPx: 16
    sectionPaddingX: 20
  - width: 1024
    containerWidth: 1014
    gridColumns: 3
    navLinksVisible: 18
    menuToggleVisible: true
    headingPx: 72
    bodyPx: 16
    sectionPaddingX: 20
  - width: 1280
    containerWidth: 1270
    gridColumns: 6
    navLinksVisible: 20
    menuToggleVisible: true
    headingPx: 72
    bodyPx: 16
    sectionPaddingX: 20
  - width: 1440
    containerWidth: 1430
    gridColumns: 7
    navLinksVisible: 21
    menuToggleVisible: true
    headingPx: 72
    bodyPx: 16
    sectionPaddingX: 20
coverage:
  statesFound: 61
  gradientsFound: 5
  rolesUnassigned: 5
  archetypesUnnamed: 0
  archetypesDetected: 0
  responsiveMeasured: true
  stylesheetsBlocked: false
  semanticRampDeclared: false
---

# Design System Inspired by Doblique

## 1. Visual Theme & Atmosphere

Doblique's design system embraces a modern, minimalist aesthetic with a vibrant blue accent that conveys trust and technology. The visual language is clean and airy, characterized by generous whitespace, soft shadows, and a primary dark ink color (`{colors.primary}` — `#121316`) that anchors headings and critical actions. The hero sections feature luminous blue gradients with radial overlays that create a sense of depth and elevation while maintaining the "light as air" positioning. Interactive elements are refined and purposeful, avoiding clutter in favor of clarity. The overall atmosphere is approachable and professional—appropriate for a free, browser-based tool platform that prioritizes user confidence and ease of use.

**Key Characteristics:**

- Clean, minimal aesthetic with emphasis on clarity and usability
- Blue accent color (`#0B6CC0`) used for decorative and brand elements
- Dark ink (`#121316`) for headings and primary CTA elements
- Soft, layered shadows creating subtle depth without heaviness
- Generous spacing and breathing room throughout layouts
- Modern sans-serif typography (calSans) with precise tracking
- Blue gradient hero sections with radial light overlays
- Neutral, accessible color palette supporting WCAG contrast standards

## 2. Color Palette & Roles

### Primary

- **Primary / Brand** (`{colors.primary}` — `#121316`): Primary CTA fills, brand accent, active states; primary text and headings. The darkest neutral, functioning as the system's main actionable ink.

### Accent Colors

- **Accent Decorative** (`{colors.accent-1}` — `#0B6CC0`): Unassigned semantic role; used as decorative accent in gradients, subtle highlights, and brand ornamentation throughout hero sections and accent typography.

### Interactive

- **Link** (`{colors.link}` — `#122C48`): Inline link text color. A dark navy used specifically for hyperlinked content to ensure legibility while maintaining visual hierarchy.

### Neutral Scale

- **Canvas** (`{colors.canvas}` — `#FBFBFB`): Default page background. Nearly white with a subtle warm tone to reduce harshness.
- **Body** (`{colors.body}` — `#4D4D4D`): Body copy and supporting text. Mid-gray providing comfortable contrast against light backgrounds.
- **Hairline** (`{colors.hairline}` — `#E4E4E4`): 1px borders, dividers, and subtle lines. A very light gray for minimal visual weight.
- **Neutral-1** (`{colors.neutral-1}` — `#6E6E6E`): Unassigned decorative neutral. Slightly darker gray for rare tertiary text roles.
- **Neutral-2** (`{colors.neutral-2}` — `#0A0A0A`): Unassigned decorative neutral. Near-black used for strong backgrounds or deep shadows.
- **Neutral-3** (`{colors.neutral-3}` — `#000000`): Unassigned decorative neutral. Pure black for maximum contrast in rare cases.
- **Neutral-4** (`{colors.neutral-4}` — `#D4D4D4`): Unassigned decorative neutral. Light gray for hover states or disabled backgrounds.

## 3. Typography Rules

### Font Family

**Primary:** calSans with fallback to system sans-serif stack.  
**Code:** ui-monospace (for inline code and code blocks).

### Hierarchy

| Role           | Font         | Size  | Weight | Line Height | Letter Spacing | Notes                                                         |
| -------------- | ------------ | ----- | ------ | ----------- | -------------- | ------------------------------------------------------------- |
| Display XXL    | calSans      | 176px | 600    | 0.85        | -7.04px        | Hero display text; rarely used, only on largest hero sections |
| Display XL     | calSans      | 72px  | 600    | 1.05        | -1.8px         | Main page headlines; tight leading with negative tracking     |
| Heading LG     | calSans      | 32px  | 700    | 1.00        | -0.32px        | Section headings; strong weight for visual hierarchy          |
| Heading MD     | calSans      | 30px  | 600    | 1.20        | -0.75px        | Secondary headings; wider spacing than LG                     |
| Heading SM     | calSans      | 24px  | 600    | 1.33        | -0.6px         | Tertiary headings and card titles                             |
| Heading XS     | calSans      | 17px  | 600    | 1.41        | 0px            | Small headings and labels requiring emphasis                  |
| Body LG        | calSans      | 18px  | 450    | 1.56        | 0px            | Large body text for introductions or featured content         |
| Body LG Loose  | calSans      | 18px  | 450    | 1.78        | 0px            | Large body with generous leading; used for readable blocks    |
| Body MD        | calSans      | 15px  | 450    | 1.60        | 0px            | Default body copy weight; primary reading text                |
| Body MD Tight  | calSans      | 15px  | 500    | 1.35        | 0px            | Body text with tighter line spacing for compact layouts       |
| Body MD Strong | calSans      | 15px  | 500    | 1.50        | 0px            | Medium-weight body for emphasis within copy; links            |
| Body SM        | calSans      | 14px  | 500    | 1.43        | 0px            | Small body text for captions, metadata, or footer content     |
| Button         | calSans      | 15px  | 600    | 1.50        | 0px            | Button text; consistent size across button types              |
| Label          | calSans      | 16px  | 450    | 1.50        | 0px            | Form labels and caption text                                  |
| Code           | ui-monospace | 12px  | 500    | 1.33        | 0px            | Inline code and code blocks; monospace rendering              |

### Principles

- Display and heading sizes use negative letter-spacing (tighter tracking) to reinforce visual weight and hierarchy.
- Body text maintains optical simplicity with zero letter-spacing and generous line height (1.56–1.78) for readability.
- Medium weights (500) are used for subtle emphasis within body copy and form labels, avoiding heavy reliance on font weight shifts.
- Calligraphic sans-serif (calSans) dominates the system; code elements use true monospace to signal technical content.
- All font weights cluster around 450–600 for body and heading roles; bolder weights (700) reserved for strong emphasis.

## 4. Component Stylings

### Buttons

**Primary / Text Button (dark, full opacity)**

- Background: `rgba(0, 0, 0, 0)` (transparent)
- Text Color: `rgb(255, 255, 255)` (white)
- Font: `{typography.button}` (15px, 600, line-height 1.5)
- Padding: `0px 16px`
- Height: `40px`
- Border Radius: `{rounded.md}` (10px)
- Border: `0px`
- Box Shadow: `rgba(255, 255, 255, 0.16) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.1) 0px -1px 0px 0px inset, rgba(0, 0, 0, 0.35) 0px 0px 0px 1px`
- Hover State: Box shadow `rgba(255, 255, 255, 0.1) 0px 1px inset, rgba(0, 0, 0, 0.18) 0px -1px inset, rgba(0, 0, 0, 0.45) 0px 0px 0px 1px, rgba(0, 0, 0, 0.5) 0px 5px 14px -9px`
- Active State: Box shadow `rgba(0, 0, 0, 0.2) 0px 2px 4px inset, rgba(0, 0, 0, 0.35) 0px 0px 0px 1px`

**Secondary / Text Button (light, small)**

- Background: `rgba(0, 0, 0, 0)` (transparent)
- Text Color: `rgb(18, 44, 72)` (dark navy)
- Font: `{typography.body-md-strong}` (15px, 500, line-height 1.5)
- Padding: `0px 12px`
- Height: `36px`
- Border Radius: `{rounded.md}` (10px)
- Border: `0px`
- Box Shadow: `none`
- Hover State: Box shadow `rgba(255, 255, 255, 0.2) 0px 1px inset, rgba(0, 0, 0, 0.12) 0px -1px inset, rgba(0, 0, 0, 0.2) 0px 0px 0px 1px, rgba(0, 0, 0, 0.45) 0px 5px 14px -9px`
- Active State: Box shadow `rgba(0, 0, 0, 0.2) 0px 2px 4px inset, rgba(0, 0, 0, 0.15) 0px 0px 0px 1px`

**Icon Button**

- Background: `rgba(0, 0, 0, 0)` (transparent)
- Text Color: `rgb(18, 19, 22)` (`{colors.primary}`)
- Font: `{typography.button}` (16px, 600, line-height 1.5)
- Padding: `0px`
- Width / Height: `34px`
- Border Radius: `{rounded.sm}` (9px)
- Border: `0px`
- Box Shadow: `rgb(255, 255, 255) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.07) 0px -1px 0px 0px inset, rgba(0, 0, 0, 0.11) 0px 0px 0px 1px, rgba(0, 0, 0, 0.05) 0px 1px 2px 0px`
- Focus Visible: Outline `2px solid var(--ring)`

### Cards & Containers

**Standard Card (on light background)**

- Background: `rgb(255, 255, 255)` (white)
- Text Color: `rgb(18, 19, 22)` (`{colors.primary}`)
- Padding: `{spacing.sm}` (6px) on all sides
- Height: `338px` (typical)
- Border Radius: `{rounded.xl}` (18px)
- Border: `0px`
- Box Shadow: `rgb(228, 228, 228) 0px 0px 0px 1px, rgba(0, 0, 0, 0.04) 0px 1px 2px 0px, rgba(0, 0, 0, 0.08) 0px 3px 10px -4px`
- Font: `{typography.label}` (16px, 450, line-height 1.5)
- Hover State: Background `var(--hover)`, box shadow `rgba(0, 0, 0, 0.1) 0px 0px 0px 1px, rgba(0, 0, 0, 0.28) 0px 6px 16px -4px`, color `var(--fg)`, opacity `1`
- Active State: Background `var(--press)`

**Large Card (featured / hero)**

- Background: `rgb(255, 255, 255)` (white)
- Text Color: `rgb(18, 19, 22)` (`{colors.primary}`)
- Padding: `{spacing.xl}` (56px) on top/bottom and sides (56px)
- Padding: `{spacing.xxxl}` (32px) on bottom override
- Border Radius: `{rounded.xl}` (24px)
- Border: `0px`
- Box Shadow: `rgb(228, 228, 228) 0px 0px 0px 1px, rgba(18, 44, 72, 0.35) 0px 24px 48px -28px`
- Font: `{typography.label}` (16px, 450, line-height 1.5)
- Hover State: Color `var(--accent-fg)`, box shadow `rgba(255, 255, 255, 0.25) 0px 1px inset, rgba(0, 0, 0, 0.08) 0px -1px inset, rgba(0, 0, 0, 0.15) 0px 0px 0px 1px`

### Inputs & Forms

**Text Input (default)**

- Background: `var(--hover)` or light surface
- Text Color: `rgb(18, 19, 22)` (primary ink)
- Padding: `{spacing.md}` (16px) horizontal, `{spacing.sm}` (12px) vertical (inferred)
- Border Radius: `{rounded.none}` (0px) — sharp corners
- Border: `1px solid {colors.hairline}`
- Box Shadow: `inset 0 0 0 1px var(--field-ring)` (default)
- Focus Visible: Box shadow `0 0 0 1.5px var(--ring), var(--layer-inner-shadow)`, outline `none`
- Hover State: Box shadow `inset 0 0 0 1px var(--field-ring-hover)`
- Disabled State: Opacity `0.5`, box shadow `inset 0 0 0 1px var(--field-ring)`

### Navigation

**Navigation Bar (default)**

- Background: `rgba(0, 0, 0, 0)` (transparent)
- Text Color: `rgb(18, 19, 22)` (`{colors.primary}`)
- Height: `36px`
- Padding: `0px`
- Border Radius: `{rounded.none}` (0px)
- Font: `{typography.label}` (16px, 450, line-height 1.5)
- Box Shadow: `none`
- Hover State: Background `var(--hover)`, color `var(--fg)`
- Active State: Background `var(--press)`
- Focus Visible: Outline `2px solid var(--ring)`

**Navigation Link / Menu Item**

- Font: `{typography.label}` (16px, 450, line-height 1.5)
- Hover State: Color `var(--fg)`, text-decoration `underline`, box shadow `0 0 0 1px var(--field-ring-hover), 0 1px 2px #0000000d, 0 8px 20px -10px #0000002e`
- Focus Visible: Outline `2px solid var(--ring)`, border-radius `{rounded.xs}` (6px)

### Badges

**Text Badge (small)**

- Background: `rgba(0, 0, 0, 0)` (transparent)
- Text Color: `rgb(77, 77, 77)` (`{colors.body}`)
- Font: `{typography.body-md-strong}` (15px, 500, line-height 1.35)
- Padding: `5px 10px`
- Height: `32px`
- Border Radius: `{rounded.sm}` (9px)
- Border: `0px`
- Box Shadow: `none`
- Hover State: Filter `brightness(1.06)`

## 5. Layout Principles

### Spacing System

The spacing system uses a base unit of `{spacing.xs}` (8px) with a 4px sub-unit for micro spacing. All spacing values scale uniformly, supporting both tight and generous layouts.

- `{spacing.xxs}` = 4px (micro spacing between tight elements)
- `{spacing.xs}` = 8px (base unit; small gaps)
- `{spacing.sm}` = 12px (small component padding)
- `{spacing.md}` = 16px (standard component padding; default horizontal spacing)
- `{spacing.lg}` = 20px (generous component padding; section breaks)
- `{spacing.xl}` = 24px (large padding; card internals)
- `{spacing.xxl}` = 28px (extra-large padding)
- `{spacing.xxxl}` = 32px (hero/featured card padding)
- `{spacing.section}` = 40px (vertical spacing between major sections)
- `{spacing.band}` = 48px (padding within full-width color blocks)

### Grid & Container

- **Max Width:** Content container max-width measured at 1430px (viewport 1440px with 10px padding each side).
- **Content Column:** 1270px (1430px minus 160px total horizontal padding).
- **Grid Columns:** Measured responsive grid:
  - 375px: 2 columns
  - 768px: 3 columns
  - 1024px: 3 columns
  - 1280px: 6 columns
  - 1440px: 7 columns
- **Section Padding:** Consistent `{spacing.md}` (16px) horizontal padding at all breakpoints.
- **Container Pattern:** Cards and containers sit within the main content column with symmetrical padding; full-width color blocks extend edge-to-edge with internal padding-x at section level.

### Whitespace Philosophy

Doblique emphasizes breathing room. Cards, headings, and copy sections are separated by `{spacing.section}` (40px) or `{spacing.band}` (48px) of vertical space, creating clear visual zones. Micro-spacing (`{spacing.xxs}` to `{spacing.sm}`) is reserved for tightly related elements (icon + text, label + field). The design avoids clustered content; generous whitespace signals simplicity and builds confidence in the interface.

### Border Radius Scale

| Radius | Value | Component Roles                                     |
| ------ | ----- | --------------------------------------------------- |
| none   | 0px   | Images, inputs, cards at desktop (certain contexts) |
| xs     | 6px   | Badge text, icon buttons, link focus state          |
| sm     | 9px   | Badge text, some icon button variants               |
| md     | 10px  | Primary buttons, secondary buttons                  |
| lg     | 12px  | Specific card and container variants                |
| xl     | 18px  | Standard cards; featured/hero cards use 24px        |

Component radii are role-specific: buttons consistently use `{rounded.md}` (10px), while cards range from `{rounded.none}` (0px) in data tables to `{rounded.xl}` (18px) in hero layouts. No system-wide rounding style; context determines the curve.

## 6. Depth & Elevation

| Level                 | Treatment                                                                                                                                                        | Use                                                         |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Flat                  | No shadow; `box-shadow: none`                                                                                                                                    | Navigation bars, input fields (default), badges, text links |
| Micro (sm)            | `rgb(228, 228, 228) 0px 0px 0px 1px, rgba(0, 0, 0, 0.04) 0px 1px 2px 0px, rgba(0, 0, 0, 0.08) 0px 3px 10px -4px`                                                 | Standard cards, containers, light hover states              |
| Light (md)            | `rgb(255, 255, 255) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.07) 0px -1px 0px 0px inset, rgba(0, 0, 0, 0.11) 0px 0px 0px 1px, rgba(0, 0, 0, 0.05) 0px 1px 2px 0px` | Default button appearance, subtle lift                      |
| Medium (lg)           | `rgba(255, 255, 255, 0.16) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.1) 0px -1px 0px 0px inset, rgba(0, 0, 0, 0.35) 0px 0px 0px 1px`                                | Button hover/active states, enhanced depth                  |
| Thin Line (xl)        | `rgb(228, 228, 228) 0px 1px 0px 0px`                                                                                                                             | Navigation underlines, dividers                             |
| Hover Card            | `rgba(0, 0, 0, 0.1) 0px 0px 0px 1px, rgba(0, 0, 0, 0.28) 0px 6px 16px -4px`                                                                                      | Card hover elevation; increased drop shadow                 |
| Featured (large card) | `rgb(228, 228, 228) 0px 0px 0px 1px, rgba(18, 44, 72, 0.35) 0px 24px 48px -28px`                                                                                 | Hero cards, featured containers, strong lift                |

**Shadow Philosophy:** Doblique employs a **layered-micro** elevation strategy. Shadows combine multiple transparent layers (inset highlights, border strokes, and drop shadows) to create barely-perceptible depth without visual heaviness. The system avoids monolithic shadows in favor of stacked, semi-transparent layers that build subtly. Inset white/light strokes at the top and dark strokes at the bottom reinforce material-inspired beveling. This approach maintains the "light as air" aesthetic while signaling interactive affordance through depth cues.

### Opacity Levels

- `0.60` (60%) — Soft hover or muted state; interactive element at reduced prominence
- `0.75` (75%) — Moderate transparency; background overlays
- `0.78` (78%) — Subtitle or secondary text opacity
- `0.82` (82%) — Near-full opacity; subtle dimming
- `0.85` (85%) — Hover state for interactive text; slightly reduced emphasis
- `0.90` (90%) — Minor opacity reduction; emphasis reduction without severe dim

### Z-index / Layering

- **Base:** `z-index: 1` — Default stacking context for page content
- **Base (alternate):** `z-index: 9` — Elevated default layer (rare use)
- **Dropdown:** `z-index: 10` — Menus, dropdowns, popovers above base content
- **Dropdown (elevated):** `z-index: 40` — Stacked dropdowns or modal-level overlays

## 7. Do's and Don'ts

### Do

- Use `{colors.primary}` (`#121316`) for all primary headings, CTA buttons, and key interactive states. This is the system's anchor color and signals actionability.
- Maintain at least `{spacing.md}` (16px) of horizontal padding within cards and containers; avoid edge-flush layouts.
- Apply `{typography.body-md}` (15px, 450 weight) as the default body text size and weight. Optimize for readability on screens from 375px to 1440px.
- Use `{rounded.md}` (10px) for all standard buttons and interactive elements unless component role specifies otherwise (e.g., cards use `{rounded.xl}`).
- Combine inset highlights and drop shadows from the elevation table rather than inventing new shadow values. Maintain visual consistency through the layered-micro shadow vocabulary.
- Employ generous vertical spacing (`{spacing.section}` / `{spacing.band}`) between major sections. Breathing room is a core design principle.
- Extend hero sections and color blocks to full viewport width; apply `{spacing.band}` (48px) internal padding for visual balance.
- Test all interactive states (hover, active, focus, disabled) across all button and card variants. Verify focus rings are visible with at least `1.5px` stroke and clearly distinguishable from background.
- Use the breakpoint table provided; do not invent new responsive thresholds. Adjust component sizes smoothly as grid columns change.

### Don't

- Do not apply `{colors.accent-1}` (`#0B6CC0`) as a primary interactive color. Reserve it for decorative accents and gradient overlays; use `{colors.primary}` for actionable elements.
- Do not invent new shadow values or use simple, single-layer shadows. Always compose shadows from the provided micro-layer table (sm, md, lg, xl variants).
- Do not apply uniform border-radius across all components. Buttons use `{rounded.md}`, cards use `{rounded.xl}`, and some inputs use `{rounded.none}` — context matters.
- Do not reduce body text below `{typography.body-md}` (15px) on any standard content area. Smaller text (e.g., captions) should use `{typography.body-sm}` (14px) only for supporting metadata.
- Do not mix font families. calSans is the primary typeface for all UI text; ui-monospace is only for code blocks and inline code snippets.
- Do not apply opacity below `0.60` for interactive elements. Disabled states and overlays may use lower opacity, but interactive text must remain legible.
- Do not collapse vertical section spacing below `{spacing.section}` (40px). Tight spacing diminishes visual hierarchy and contradicts the "light as air" aesthetic.
- Do not use `{colors.link}` (`#122C48`) for any element other than inline hyperlinks. Avoid applying it to buttons or headings.
- Do not ignore the responsive grid. Use the 2→3→3→6→7 column progression at the stated breakpoints rather than inventing custom column counts.

## 8. Responsive Behavior

### Breakpoints

| Viewport | Content Width | Grid Columns | Nav Links Visible | Menu Toggle | Heading (H1)                     | Body Text                     | Section Padding-X     |
| -------- | ------------- | ------------ | ----------------- | ----------- | -------------------------------- | ----------------------------- | --------------------- |
| 375px    | 365px         | 2            | 15 visible        | Yes         | `{typography.heading-sm}` (24px) | `{typography.body-md}` (15px) | `{spacing.md}` (16px) |
| 768px    | 758px         | 3            | 15 visible        | Yes         | `{typography.heading-md}` (30px) | `{typography.body-md}` (15px) | `{spacing.md}` (16px) |
| 1024px   | 1014px        | 3            | 18 visible        | Yes         | `{typography.display-xl}` (72px) | `{typography.body-md}` (15px) | `{spacing.md}` (16px) |
| 1280px   | 1270px        | 6            | 20 visible        | Yes         | `{typography.display-xl}` (72px) | `{typography.body-md}` (15px) | `{spacing.md}` (16px) |
| 1440px   | 1430px        | 7            | 21 visible        | Yes         | `{typography.display-xl}` (72px) | `{typography.body-md}` (15px) | `{spacing.md}` (16px) |

### Touch Targets

- Minimum touch target size: `34px × 34px` for icon buttons (measured from extracted component data).
- Standard button heights: `40px` (primary/secondary) and `36px` (secondary small).
- Padding around text-based buttons ensures clickable area extends beyond visual bounds; apply consistent `{spacing.md}` (16px) horizontal padding.
- Navigation items should maintain at least `{spacing.md}` (16px) of horizontal spacing to prevent accidental activation.

### Collapsing Strategy

- **Mobile (375px):** Grid collapses to 2 columns; heading size drops to `{typography.heading-sm}` (24px); navigation remains visible with 15 links (horizontal scrolling or wrapping as needed); menu toggle appears for drawer access if needed.
- **Tablet (768px):** Grid expands to 3 columns; heading size increases to `{typography.heading-md}` (30px); 15 navigation links remain visible; toggle still present.
- **Small Desktop (1024px):** Grid remains 3 columns; heading jumps to full `{typography.display-xl}` (72px); 18 navigation links visible; toggle retained.
- **Large Desktop (1280px+):** Grid scales to 6–7 columns; all typography reaches maximum sizing; 20–21 navigation links visible; full horizontal layout locked.
- **Horizontal Padding:** Consistent `{spacing.md}` (16px) maintained across all breakpoints. Full-width blocks (hero, color sections) apply internal padding-x at the section level while extending to viewport edges.

## 9. Agent Prompt Guide

### Quick Color Reference

- **Primary CTA:** Primary (`{colors.primary}` — `#121316`)
- **Accent / Decorative:** Accent-1 (`{colors.accent-1}` — `#0B6CC0`)
- **Background:** Canvas (`{colors.canvas}` — `#FBFBFB`)
- **Heading Text:** Primary (`{colors.primary}` — `#121316`)
- **Body Text:** Body (`{colors.body}` — `#4D4D4D`)
- **Link Text:** Link (`{colors.link}` — `#122C48`)
- **Borders / Dividers:** Hairline (`{colors.hairline}` — `#E4E4E4`)

### Iteration Guide

1. **Typography Foundation:** All body copy defaults to `{typography.body-md}` (15px, 450 weight, 1.6 line-height). Headings use negative letter-spacing (display -1.8px, heading -0.75px, heading-sm -0.6px) to reinforce visual weight. Never use heading fonts for body text or vice versa.
2. **Color Constraint:** `{colors.primary}` (`#121316`) is the anchor for headings, primary buttons, and active states. `{colors.link}` (`#122C48`) is exclusively for hyperlinks. `{colors.accent-1}` (`#0B6CC0`) is decorative only; do not use for interactive CTAs.
3. **Button Consistency:** All buttons use `{rounded.md}` (10px) border-radius and `{typography.button}` (15px, 600 weight). Primary buttons have transparent backgrounds with inset white highlight and dark border (shadow `rgba(255, 255, 255, 0.16) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.1) 0px -1px 0px 0px inset, rgba(0, 0, 0, 0.35) 0px 0px 0px 1px`). Always include hover/active shadow states from the elevation table.
4. **Card Radius Variance:** Standard cards use `{rounded.xl}` (18px); featured/hero cards use 24px. Do not round all cards the same way — differentiate by context and card size.
5. **Spacing Discipline:** Use `{spacing.md}` (16px) as the default gap between components. Larger sections are separated by `{spacing.section}` (40px) or `{spacing.band}` (48px). Never collapse spacing below `{spacing.xxs}` (4px) without explicit design intent.
6. **Responsive Grid:** Apply 2-column layout at 375px, scale to 3 at 768px, maintain 3 until 1280px (6 columns), then 7 at 1440px. Heading sizes scale: 24px → 30px → 72px at the breakpoint transitions. Do not invent intermediate breakpoints.
7. **Focus & Accessibility:** All interactive elements must have visible focus state (outline `2px solid var(--ring)` or box-shadow equivalent). Test in a screen reader; ensure semantic HTML (buttons are `<button>`, links are `<a>`, headings are `<h1>`–`<h6>`).
8. **Shadow Composition:** Never use flat `box-shadow: 0px 2px 4px rgba(0, 0, 0, 0.1)`. Always compose shadows from the table (sm/md/lg/xl). Include inset highlights for beveled appearance on buttons/inputs (e.g., white inset stroke at top, dark at bottom).
9. **Opacity for States:** Disabled state = `opacity: 0.5`. Hover on text = `opacity: 0.85–0.90`. Do not exceed `opacity: 0.90` without specific reason; maintain legibility.
10. **Canvas Default:** Page background is always `{colors.canvas}` (`#FBFBFB`). Cards are pure white (`rgb(255, 255, 255)`). Neutral surfaces scale from `#FBFBFB` (lightest) through body text `#4D4D4D` to primary ink `#121316` (darkest). No undeclared neutral shades.

## 10. Known Gaps

- **Semantic Status Colors:** The site does not declare error, success, warning, or info states in its markup or stylesheets. No semantic color ramp exists. If form validation or alerts are added, status colors must be defined separately and are not part of this extraction.
- **Unassigned Neutral Roles:** Five extracted colors (`{colors.neutral-1}` `#6E6E6E`, `{colors.neutral-2}` `#0A0A0A`, `{colors.neutral-3}` `#000000`, `{colors.neutral-4}` `#D4D4D4`) lack explicit semantic roles in the measured UI. These are described as decorative only; their actual application in future features was not observed.
- **Limited Component Coverage:** This extraction analyzed the public landing page only. Surfaces behind authentication (user dashboards, account settings, admin panels) were not visited and may introduce new components, color roles, or layout patterns not reflected here.
- **Interaction State Gaps:** While many hover and active states were extracted, focus states on some component types (e.g., disabled buttons, radio buttons, checkboxes) were not explicitly measured. Assume default browser focus rings or compose from provided shadow table where needed.
- **Gradient Precision:** Hero sections use complex radial + linear gradient overlays. The exact radial center positions and color stops were captured verbatim but may require fine-tuning in implementation due to viewport-dependent rendering.
- **Dark Mode:** This extraction captures the light theme only. No evidence of a shipped dark-mode variant exists in the measured markup. Any dark mode implementation is aspirational and outside the scope of this document.
- **Animation & Motion:** Interaction states do not include CSS animations, transitions, or timing curves. While one hover rule includes `transform: translateY(-3px)`, the transition duration and easing are not declared in the extracted data.
- **Font Loading & Fallbacks:** The calSans font stack was measured as used but may include custom web fonts. Fallback behavior, font-weight rendering, and loading performance are not addressed here.
- **Breakpoint Precision:** Measured breakpoints are where layout changes occurred at the time of extraction. Future redesigns or device-specific tweaks may require adjustment outside these fixed thresholds.

---

version: alpha
name: Doblique Air
description: A bright, lightweight utility system with playful sky imagery, strong clarity, and compact product-focused controls.
colors:
primary: "#121316"
secondary: "#4D4D4D"
tertiary: "#4BA8F7"
neutral: "#FBFBFB"
surface: "#FFFFFF"
on-surface: "#121316"
error: "#D94B4B"
border: "#E4E4E4"
accent-sky: "#4BA8F7"
typography:
headline-display:
fontFamily: Cal Sans
fontSize: 72px
fontWeight: 600
lineHeight: 75.6px
letterSpacing: -1.8px
headline-lg:
fontFamily: Cal Sans
fontSize: 30px
fontWeight: 600
lineHeight: 36px
letterSpacing: -0.75px
headline-md:
fontFamily: Cal Sans
fontSize: 24px
fontWeight: 600
lineHeight: 32px
letterSpacing: -0.6px
headline-sm:
fontFamily: Cal Sans
fontSize: 18px
fontWeight: 600
lineHeight: 22px
body-lg:
fontFamily: Cal Sans
fontSize: 18px
fontWeight: 600
lineHeight: 28px
body-md:
fontFamily: Cal Sans
fontSize: 16px
fontWeight: 600
lineHeight: 28px
body-sm:
fontFamily: Cal Sans
fontSize: 15px
fontWeight: 500
lineHeight: 24px
label-lg:
fontFamily: Cal Sans
fontSize: 16px
fontWeight: 600
lineHeight: 24px
label-md:
fontFamily: Cal Sans
fontSize: 15px
fontWeight: 600
lineHeight: 22px
label-sm:
fontFamily: Cal Sans
fontSize: 13px
fontWeight: 600
lineHeight: 18px
caption:
fontFamily: Cal Sans
fontSize: 13px
fontWeight: 500
lineHeight: 18px
micro:
fontFamily: Cal Sans
fontSize: 12px
fontWeight: 500
lineHeight: 16px
rounded:
none: 0px
sm: 4px
md: 10px
lg: 18px
xl: 24px
full: 9999px
spacing:
xs: 8px
sm: 16px
md: 24px
lg: 40px
xl: 64px
components:
button-primary:
backgroundColor: "#2C2E33"
textColor: "#FFFFFF"
typography: "{typography.label-md}"
rounded: "{rounded.md}"
padding: "13px 16px"
size: "148px"
height: "40px"
button-secondary:
backgroundColor: "transparent"
textColor: "{colors.on-surface}"
typography: "{typography.label-md}"
rounded: "{rounded.sm}"
padding: "13px 16px"
size: "148px"
height: "40px"
button-link:
backgroundColor: "transparent"
textColor: "{colors.secondary}"
typography: "{typography.body-sm}"
rounded: "{rounded.none}"
padding: "0px"
card:
backgroundColor: "{colors.surface}"
textColor: "{colors.on-surface}"
rounded: "{rounded.lg}"
padding: "6px"
input:
backgroundColor: "{colors.surface}"
textColor: "{colors.on-surface}"
typography: "{typography.body-sm}"
rounded: "{rounded.md}"
padding: "12px 14px"
height: "40px"
chip:
backgroundColor: "{colors.neutral}"
textColor: "{colors.on-surface}"
typography: "{typography.label-sm}"
rounded: "{rounded.full}"
padding: "6px 10px"
navbar:
backgroundColor: "transparent"
textColor: "{colors.on-surface}"
typography: "{typography.label-md}"
padding: "16px 24px"
dropzone:
backgroundColor: "{colors.surface}"
textColor: "{colors.on-surface}"
rounded: "{rounded.lg}"
padding: "24px"
feature-tile:
backgroundColor: "transparent"
textColor: "{colors.on-surface}"
typography: "{typography.body-md}"
padding: "16px 24px"

---

# Doblique Air

## Overview

Doblique feels airy, friendly, and product-first: a browser tool suite presented with the ease of a consumer app and the clarity of a utility dashboard. The visual tone is bright and optimistic, using sky imagery and strong black typography to keep the page readable without feeling heavy. Spacing is generous in the hero and content sections, but controls stay compact and efficient, reflecting a tool-oriented audience that wants speed and simplicity.

## Colors

- **Primary (#121316):** The core ink tone for headlines, body copy, icons, and key UI chrome. It delivers the sharp contrast that keeps the interface crisp against the sky background and white surfaces.
- **Secondary (#4D4D4D):** A softer supporting text color for navigation links, secondary labels, and subtle utility text. It helps reduce visual weight without losing legibility.
- **Tertiary (#4BA8F7):** A bright sky-blue accent used to echo the background art and signal freshness, motion, and approachability. It works well for highlights, illustrative moments, and active states.
- **Neutral (#FBFBFB):** A near-white backdrop tone that supports the light overall mood and keeps sections feeling open. Use it for page backgrounds and quiet surfaces.
- **Surface (#FFFFFF):** The clean card and control surface color. It creates separation from the atmospheric background while remaining visually soft.
- **On-surface (#121316):** The default text color on white cards, inputs, and panels. This maintains the site’s strong contrast and compact editorial look.
- **Border (#E4E4E4):** A faint gray used for outlines, card edges, and structural separation. Borders are subtle rather than decorative.
- **Error (#D94B4B):** Reserved for destructive actions and validation feedback. It should remain sparing so it doesn’t disrupt the calm, airy system.

## Typography

The system is built on Cal Sans, a rounded, confident sans serif that feels modern and slightly playful while still professional. Display text uses bold weights and tight negative letter spacing, especially in the main hero headline, to create a punchy, compact editorial presence.

- **headline-display / h1:** Large 72px, 600 weight, with strong negative tracking for the hero statement.
- **headline-lg / h2:** Used for section titles and prominent supporting headings; still compact and assertive.
- **headline-md / h3:** Ideal for card titles, tool names, and feature headings.
- **headline-sm / h4:** Small but still semibold, suited to UI labels that need emphasis.
- **body-lg and body-md:** Used for explanatory copy and supporting descriptions. The line height is generous enough to keep long utility descriptions readable.
- **body-sm and label levels:** Used for navigation, controls, metadata, and button text. Uppercase styling is not a dominant pattern here; clarity and brevity matter more than decorative casing.
- **caption and micro:** For helper text, trust messages, and quiet supporting information such as device/privacy notes.

## Layout

The layout is centered and hero-led, with a strong vertical hierarchy and a fixed-feeling content column rather than a dense dashboard grid. Major content blocks sit on a broad canvas with lots of breathing room, and the central dropzone becomes the dominant focal point.

Spacing follows a simple rhythm based on 8px increments: xs 8px, sm 16px, md 24px, lg 40px, and xl 64px. Use these values to keep the page coherent, with larger jumps for major section separation and smaller gaps inside cards and controls. Cards and panels use modest internal padding rather than oversized gutters, reinforcing the lightweight utility feel.

## Elevation & Depth

Depth is handled subtly. The system relies on white surfaces, soft borders, and a small, refined shadow rather than dramatic elevation. The card treatment uses a delicate outline plus light shadow to float above the background without feeling heavy or glossy.

The overall look is intentionally flat outside of the main dropzone and top search fields, so contrast and layering come from tonal separation, not stacked shadows. This keeps the interface calm and fast, which matches the “light as air” positioning.

## Shapes

The shape language is soft but restrained. Interactive elements use a medium radius around 10px, while cards expand to 18px for a friendlier, more approachable container feel. Full rounding is reserved for pills, chips, and compact badges.

Avoid overly ornate curves. The system should feel polished and modern, with enough softness to match the sky theme but enough structure to keep tool interfaces efficient.

## Components

**Buttons**

- Primary buttons use `button-primary`: dark fill, white text, 10px radius, and compact 13px 16px padding. They should feel decisive and tactile, like the “Choose a file” action.
- Secondary buttons use `button-secondary`: transparent fill, dark text, and an outlined treatment with a smaller 4px radius. Use them for less prominent actions.
- Link buttons use `button-link`: minimal, text-only, no border or fill. Use these for navigation-like actions and subtle helpers.
- Buttons should remain compact at about 40px tall, with semibold text and no overly wide horizontal padding.

**Cards**

- Use `card` for the main upload surface and similar framed modules. White background, 18px rounding, and a very light shadow create a soft floating panel.
- Card padding should stay modest; the container itself should feel light, not bulky.

**Inputs**

- Inputs are clean white fields with subtle borders and rounded corners. The search bar and tool search field should be visually simple, with clear icon placement and comfortable but compact padding.
- Maintain high contrast between placeholder text and the white surface, but avoid heavy emphasis.

**Dropzone**

- `dropzone` should be the largest interactive surface on the page, centered and highly legible.
- The content hierarchy inside the dropzone should be icon first, then headline, then supporting text, then primary action.
- Keep the padding spacious so the panel feels inviting without becoming empty.

**Navbar**

- Navigation is slim, horizontally distributed, and text-forward. Links should be lightweight and compact, with dropdown indicators used sparingly.
- The brand mark should remain crisp and dark, with the search field and theme toggle aligned to the right.

**Feature tiles**

- Feature blocks like Free, Private, and Light should be minimal, centered, and icon-led.
- Use simple vertical stacks with small labels and short supporting copy. Divider lines may be used to separate tiles, but they should stay faint.

**Chips and badges**

- Chips should be pill-shaped and understated, using neutral backgrounds and concise text. Reserve them for small labels, keyboard hints, or status cues.

## Do's and Don'ts

- Do keep the interface bright, airy, and centered around one primary action.
- Do use Cal Sans with strong weights and tight headline tracking for a confident utility feel.
- Do favor subtle borders and light shadow over heavy depth effects.
- Do keep controls compact, especially buttons and inputs, so the page feels efficient.
- Don't introduce dark surfaces broadly; the design should stay predominantly light.
- Don't use overly rounded or bubbly shapes beyond the defined pill treatments.
- Don't overdecorate cards or inputs with strong gradients, thick shadows, or noisy chrome.
- Don't make secondary text too faint; readability is essential in a utility-focused product.
