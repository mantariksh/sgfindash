---
name: Kinetic Finance
colors:
  surface: '#fbf9f8'
  surface-dim: '#dcd9d9'
  surface-bright: '#fbf9f8'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f6f3f2'
  surface-container: '#f0eded'
  surface-container-high: '#eae8e7'
  surface-container-highest: '#e4e2e1'
  on-surface: '#1b1c1c'
  on-surface-variant: '#414752'
  inverse-surface: '#303030'
  inverse-on-surface: '#f3f0f0'
  outline: '#727784'
  outline-variant: '#c1c6d4'
  surface-tint: '#005eb4'
  primary: '#005bb0'
  on-primary: '#ffffff'
  primary-container: '#2474d2'
  on-primary-container: '#fefcff'
  inverse-primary: '#a8c8ff'
  secondary: '#006c49'
  on-secondary: '#ffffff'
  secondary-container: '#76f7bc'
  on-secondary-container: '#00714c'
  tertiary: '#a53600'
  on-tertiary: '#ffffff'
  tertiary-container: '#c74e1b'
  on-tertiary-container: '#fffbff'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d5e3ff'
  primary-fixed-dim: '#a8c8ff'
  on-primary-fixed: '#001b3c'
  on-primary-fixed-variant: '#00468a'
  secondary-fixed: '#79fabf'
  secondary-fixed-dim: '#5adda4'
  on-secondary-fixed: '#002113'
  on-secondary-fixed-variant: '#005236'
  tertiary-fixed: '#ffdbcf'
  tertiary-fixed-dim: '#ffb59b'
  on-tertiary-fixed: '#380d00'
  on-tertiary-fixed-variant: '#812900'
  background: '#fbf9f8'
  on-background: '#1b1c1c'
  surface-variant: '#e4e2e1'
typography:
  headline-lg:
    fontFamily: Inter
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 36px
  heading-md:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '700'
    lineHeight: 28px
  subheading-sm:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
  body-base:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-xs:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.02em
  caption-xs:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
  chart-micro:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '500'
    lineHeight: 14px
  headline-lg-mobile:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  xs: 0.25rem
  sm: 0.5rem
  md: 1rem
  lg: 1.5rem
  xl: 2rem
  xxl: 3rem
  container-max: 1140px
  gutter: 1rem
motion:
  dur-instant: 120ms
  dur-fast: 180ms
  dur-base: 260ms
  dur-slow: 420ms
  dur-draw: 700ms
  ease-out: cubic-bezier(0.16, 1, 0.3, 1)
  ease-in-out: cubic-bezier(0.65, 0, 0.35, 1)
  ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1)
  stagger-step: 40ms
---

## What this product is

A Singapore-specific **retirement planner** (CPF / SRS aware). It is NOT a
spending tracker, budgeting app, or transactions feed. There are no merchant
logos, no category donuts of last month's spending, no card carousels, no
"recent transactions" lists, no credit scores, no rewards. Every screen serves
one question: *given what I earn, spend, and hold in CPF and SRS today, when
can I retire, and what must I save each month to get there?*

The audience builds spreadsheets. They will not trust a number they cannot
audit, so the model is never a black box: assumptions are a first-class,
visible, overridable surface.

## Brand & Style

Modern, high-precision financial utility balancing mathematical rigor with
human warmth: **friendly but professional**. Approachable and calm without ever
becoming cute — no mascots, no confetti, no emoji as UI, no exclamation marks
in system copy. Authority comes from precision and plain language, not from
austerity.

A hybrid of **Modern Corporate** and **Minimalism**:
- **Clarity & Trust:** a "barely-there" warm pearl canvas, low glare, premium.
- **Precision:** tabular numerals for every financial figure, so digits never
  jitter while values animate.
- **Fluidity:** live mathematical feedback — every input change smoothly moves
  every dependent figure on screen.
- **Structured Hierarchy:** white cards with hairline borders organise dense
  data without clutter.

## Colors

Functional colour-coding for financial scenarios and states.

- **Primary (Singapore Ocean Blue `#2a78d6`):** the current trajectory, primary
  actions, active navigation. The "source of truth" line.
- **Secondary (Emerald `#1baf7a`):** growth, the higher savings band, completed
  and success states.
- **Tertiary (Warm Coral `#eb6834`):** the lower savings band, and attention
  areas such as locked-tab pitches and critical assumptions.
- **Neutral (Deep Slate Ink):** high-contrast legibility on white surfaces.
- **Functional tinting:** alerts use low-saturation accents (e.g. `#e7f5ff`
  info blue) to stay soft and approachable.
- **Never encode meaning in colour alone** — every coloured line, band, or
  status also carries a label, icon, or dash pattern.

## Typography

- **Tabular numbers:** all money, percentages, and ages use
  `font-variant-numeric: tabular-nums`.
- **Weights:** 700 for titles and primary value callouts; 600 for secondary
  metrics; 400 for body.
- **Seeded vs. entered:** 11–12px micro-text distinguishes seeded defaults from
  user-entered data, so users always know where a number came from.

## Layout & Spacing

- **Grid:** 12-column responsive grid, `container-max` 1140px. Major sections
  are 3 columns on desktop, 2 on tablet, 1 on mobile.
- **Rhythm:** 8px base unit. `md` (16px) is standard card padding; `xl` (32px)
  is the vertical rhythm between page sections.
- **Sticky state:** a 64px "Summary Strip" pins to the top of the viewport once
  the dashboard hero scrolls away, keeping retirement age, monthly savings
  goal, and net worth permanently visible.

## Elevation & Depth

Tonal layers and low-contrast outlines, not heavy shadows.

- **Flat depth:** two planes — canvas (`#fbf9f8`) and surface card (`#ffffff`).
- **Borders:** 1px hairline borders in `#e6e6e6` carry most of the hierarchy.
- **Active states:** `0 2px 4px rgba(0,0,0,0.05)` only on floating tooltips and
  open dropdowns.
- **Interaction:** hover shifts border colour or background tint rather than
  growing a shadow.

## Shapes

Rounded, signalling friendliness and accessibility.

- **Standard:** buttons, cards, inputs at `0.5rem` (8px).
- **Pills:** status badges and completion indicators fully rounded.
- **Micro:** checkboxes and small markers at `0.25rem` (4px).

## Motion & Animation

Motion is a **first-class part of this product, not decoration**. The core
interaction is watching the answer move when you change an input, so animation
is how causality gets communicated. It must feel alive, never busy.

**Principles**
- **Nothing teleports.** No figure, bar, line, or panel ever changes state
  instantly.
- **Motion explains, it does not perform.** 120–420ms; nothing bounces for its
  own sake.
- **One coordinated wave per intent.** A single edit triggers one staggered
  cascade, not five independent animations racing.
- **Direct manipulation is never tweened.** Anything dragged tracks the pointer
  at 60fps with zero lag; tweens are only for changes the user did not drag.
- **`prefers-reduced-motion`:** all transforms and counters collapse to a plain
  100ms opacity/colour crossfade; values snap to final.

**Easings** — `--ease-out` cubic-bezier(0.16, 1, 0.3, 1) is the default, for
entrances and value settles. `--ease-in-out` cubic-bezier(0.65, 0, 0.35, 1) for
layout moves and tab transitions. `--ease-spring` cubic-bezier(0.34, 1.56,
0.64, 1) for small confirmations only (checkmarks, pills) — **never on money**.

**Durations** — `--dur-instant` 120ms (hover, focus ring, tint) · `--dur-fast`
180ms (button press, checkbox, tooltip) · `--dur-base` 260ms (panel/tab
crossfade, card entrance) · `--dur-slow` 420ms (number tween, chart redraw,
sticky-strip morph) · `--dur-draw` 700ms (first-paint chart line draw).

**Signature motions**

1. **Value tween — the hero motion.** Any money, age, or percentage figure that
   changes counts from its old value to its new one over 420ms `--ease-out`,
   with tabular numerals so nothing reflows. During the tween the figure's
   colour lifts toward primary and settles back — a pulse of attention. A small
   caret slides up in emerald or down in coral, then fades.
2. **Live recompute wave.** Editing a field cascades: the edited field's border
   tints primary (120ms) → sticky-strip figures tween (420ms, 40ms stagger left
   to right) → the scenario chart redraws (420ms). The stagger makes it read as
   one causal chain rather than a flicker.
3. **Chart transitions.** Line paths morph by interpolating `d` over 420ms. On
   first paint each line draws left to right via `stroke-dasharray` /
   `stroke-dashoffset` over 700ms, staggered 90ms per line. The area fill under
   the current-rate line fades 0 → 0.12 opacity. Dragging the band-width slider
   moves the upper and lower lines continuously, attached to the pointer.
4. **Sticky strip morph.** As the dashboard scrolls away the strip does not pop
   in: over 260ms the headline figures scale 1 → 0.62 and the strip background
   fades from transparent to `surface-container-low` with a hairline bottom
   border and 6px backdrop blur. Scrolling back reverses the same animation.
5. **Tab switching.** The active-tab underline slides horizontally between tabs
   (260ms `--ease-in-out`) rather than vanishing and reappearing. The outgoing
   panel fades out with translateY(-4px) over 180ms; the incoming fades in from
   translateY(6px) over 260ms with fields staggered 25ms each.
6. **Completeness meter.** The ring fills by animating `stroke-dashoffset` over
   420ms. A satisfied checklist item strikes through (200ms wipe), collapses to
   zero height (260ms), and the remaining items slide up to close the gap.
7. **Locked tab.** Hovering a locked tab lifts the padlock 2px and rotates it
   −6° over 180ms `--ease-spring`. Unlocking runs 500ms: the padlock rotates
   open and fades, the frosted overlay's blur goes 8px → 0, and the previously
   assumed values tween into live editable inputs.
8. **Onboarding.** The three questions arrive one at a time, each card fading in
   from translateY(12px) over 260ms. Answering contracts the card into a compact
   summary row (260ms) as the next enters — one continuous vertical flow, never
   a page swap. Entering the dashboard is a 420ms cross-dissolve in which the
   seeded figures tween up from zero.
9. **Staleness prompt.** Slides down from beneath its field over 260ms with
   animated height; confirming collapses it upward, leaving a checkmark that
   draws in over 300ms and fades after 1.2s.
10. **Persistence.** Saving is a 1.2s gentle opacity breathe on a small "Saved"
    pill — never a spinner, never a blocking state.

**Hover & focus** — Cards: border to `outline-variant`, background to
`surface-container-lowest`, 120ms; no translate, no shadow bloom. Buttons:
background tint 120ms, press scales to 0.98 for 90ms then releases. Focus: a
2px primary ring animating from 0 opacity at 4px offset to full at 2px offset
over 120ms.

## Components

### Buttons
- **Primary:** solid `#2a78d6`, white text, 150ms transition to `#1c62b8` on hover.
- **Secondary:** soft blue tint `#e7f5ff` with `#1c7ed6` text.
- **Ghost:** no background, blue text, subtle light-gray background on hover.

### Cards (financial containers)
- White background, `#e6e6e6` border. Headline stat cards show a prominent
  value above a `caption-xs` label.

### Form inputs
- Number fields carry explicit `S$` prefixes or `%` suffixes.
- A neutral-gray **"Seeded"** badge sits beside the label of any field still
  holding a default; it is replaced by a quiet "Edited <date>" caption once the
  user touches it.

### Progress & status
- **Completion pills:** `#e6fcf5` background with `#0ca678` text at 100%.
- **Tab indicators:** 3px solid `#2a78d6` underline on the active tab; a small
  ring or fraction shows per-tab completion; gated tabs carry a padlock.

### Charts
- **SVG lines:** 2px stroke, rounded joins. Each line is directly labelled at
  its right end with the retirement age it produces — no colour-only legend.
- **Tooltip:** white card, hairline border, over a vertical dashed guide line
  (`stroke-dasharray: 3 3`).
- **Transitions:** values tween over 420ms `--ease-out`.
