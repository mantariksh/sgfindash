# Stitch screens — SG Retirement Planner

Generated with the Stitch MCP against the **Kinetic Finance** design system
(Stitch project `16521858185088097767`, design system asset
`5a61759edeb54a7d96ea904db6c1cf7c`).

Each screen is saved twice: a `.png` render and the generated `.html`. Open any
`.html` directly in a browser — they are self-contained and include the CSS
transitions described below.

`DESIGN.md` is the exact design-system markdown uploaded to Stitch, including
the motion spec. It is the source of truth for the visual language.

## Screens

| File | Device | What it shows |
| --- | --- | --- |
| `01-onboarding` | Desktop | The three questions (age, target retirement age, savings as a **range dropdown**), no new-vs-existing fork, no sign-up wall. |
| `02-dashboard` | Desktop | Plan completeness ring + "what's missing" checklist (locked items as *unlock to add*, not penalties), three headline figures, three-line savings scenario graph with a band-width slider. |
| `03-tab-income` | Desktop | Input tabs with the sticky summary strip pinned, seeded-vs-edited field treatment, and the "still S$1,800?" staleness prompt. |
| `04-tab-cpf` | Desktop | The most SG-specific surface: SA/MA balances, BHS, and the hand-entered CPF LIFE payout cross-checked against the projected RA. |
| `05-tab-property-locked` | Desktop | The paywall. Shows the *assumed* HDB figures the model is already using and names their cost ("moves your retirement age by about 3 years"). |
| `06-tab-assumptions` | Desktop | The audit surface — every assumption with its default, an override pill, a reset chip, and a per-assumption sensitivity readout. |
| `07-subscribe-modal` | Desktop | "A kopi a month." The CTA reads *Unlock and go back to Property* — it returns you to the tab you wanted, per UX.md §3. |
| `08-mobile-dashboard` | Mobile | The dashboard reflowed to one column; chart labels move below the chart as a line-style legend. |
| `09-mobile-tabs` | Mobile | Solves "seven tabs won't fit on a phone": horizontally scrollable strip + accordion sections, with a locked row showing its assumption pitch inline. |

## Figures used

The screens use one consistent illustrative persona — age 32, target retirement
62, net worth S$214,800, savings goal S$2,340/mo against S$1,800 actual, 43%
complete.

These are **not** `DEFAULT_PLAN_INPUTS` from `src/db/schema.ts`. Those defaults
are the METHODOLOGY.md §10 regression fixture (S$866,000 liquid assets, retiring
at 45), which contradicts the onboarding copy promising "a typical 32-year-old
in Singapore". Field *labels* throughout the screens are taken verbatim from
`src/plan/fields.ts`.

## Motion

The design system carries a full motion spec (`DESIGN.md` § Motion & Animation).
The load-bearing ideas:

- **Nothing teleports.** Every changed figure counts from old to new over 420ms
  with `tabular-nums` so digits never reflow.
- **The recompute wave.** One edit produces one causal cascade: field border
  tints (120ms) → sticky-strip figures tween left-to-right, staggered 40ms →
  chart redraws (420ms). This is the product's core interaction.
- **Direct manipulation is never tweened** — the band-width slider tracks the
  pointer at 60fps; tweens are only for changes the user didn't drag.
- **Unlocking reveals rather than loads:** the padlock rotates open, the frosted
  overlay blurs 8px → 0, and the assumed values tween into editable inputs.
- `prefers-reduced-motion` collapses all of it to a 100ms opacity fade.

Easings and durations are tokenised (`--ease-out`, `--dur-slow`, …) in the
frontmatter so they can be lifted into the Mantine theme directly.
