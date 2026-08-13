# sgfindash — SG Retirement Planner

Singapore-specific retirement planning web app (CPF/SRS-aware). One public page:
dashboard on top, seven input tabs below, a sticky strip of headline figures once
the dashboard scrolls away. Freemium with tab-gated paid tier — **payments are
deliberately not implemented**; "subscribing" is a test-mode flag flip.

Status: MVP, two commits, `main` only. No CI, no deployment yet (Netlify config
is present but unused).

## Source-of-truth documents

Read these before changing behaviour — the code is an implementation of them, and
they are more authoritative than the code:

| File | What it governs |
| --- | --- |
| `METHODOLOGY.md` | The calculation model, ported from a spreadsheet. §-numbered; the code comments cite section numbers. §10 is the regression fixture. Ends with 12 **Known imperfections** that are reproduced deliberately — do not "fix" them silently. |
| `UX.md` | Product structure, page layout, user flows, free/paid tier split. |
| `ROADMAP.md` | 20 numbered methodology work items (M1–M20), P0→P3, mapped to the known imperfections. 1200+ lines — grep the headings (`grep -n '^### ' ROADMAP.md`) rather than reading it whole. |

`README.md` is mostly unmodified TanStack starter boilerplate and is **stale in
places** (it claims Tailwind; the app actually uses Mantine).

## Commands

```bash
pnpm dev              # vite dev on :3000
pnpm test             # vitest run — 26 tests, all in src/model/engine.test.ts
pnpm build            # vite build → dist/client + dist/server
pnpm check            # biome lint + format check
pnpm format           # biome format
pnpm db:indexes       # idempotent index creation (run once per new database)
pnpm generate-routes  # tsr generate → src/routeTree.gen.ts
docker compose up -d  # local MongoDB 8 on :27017
```

Package manager is **pnpm**. Import alias is `#/*` → `./src/*` (both `tsconfig`
paths and package `imports`); prefer `#/` over relative paths across directories.

## Stack

TanStack Start (SSR, file-based routing) · React 19 · Mantine 9 (+ notifications)
· Clerk (`@clerk/tanstack-react-start`) · MongoDB (official driver, no ORM) · Zod 4
· Vitest · Biome · Vite 8 · Netlify adapter.

## Architecture

```
src/
  model/          pure calculation — no I/O, no React, no rounding
    engine.ts       METHODOLOGY.md §3–§9; exports solvePlan()
    engine.test.ts  the §10 regression fixture
    scenarios.ts    dashboard's three-line savings scenario graph
  db/
    schema.ts       Zod schemas + types for the plan document; DEFAULT_PLAN_INPUTS
    mongo.ts        shared MongoClient (parked on globalThis to survive HMR)
    collections.ts  typed accessors + ensureIndexes()
  repositories/
    plan.repository.ts   ALL data access — nothing else touches the driver
  serverActions/
    planActions.ts  createServerFn handlers, each behind authMiddleware
  plan/
    usePlan.tsx     PlanProvider — owns the whole plan lifecycle (see below)
    fields.ts       field→tab mapping, labels, free/paid split (single source of truth)
    completeness.ts completeness meter, missing checklist, staleness
    local-plan.ts   localStorage persistence for anonymous visitors
  components/     DashboardSection, PlanTabs, StickyStrip, ScenarioGraph, OnboardingScreen
  routes/         __root.tsx (providers, Clerk auth in beforeLoad) + index.tsx (the page)
  integrations/   clerk/ (provider, auth-middleware), tanstack-query/
```

### Data flow

Model runs **on the client, synchronously, on every keystroke** — `usePlan`
recomputes `solvePlan()` + `computeScenarios()` in a `useMemo` over inputs. The
input→output feedback loop is the product (UX.md); persistence is a side effect,
never on the render path.

- **Anonymous**: plan lives in `localStorage` (`sgfindash.plan.v1`), written
  immediately on each edit. First visit gets the three-question onboarding.
- **Signed in**: plan lives in Mongo, one document per user with the Clerk user
  ID as `_id` (so "one plan per user" is structural, not enforced in code).
  Edits apply optimistically and flush behind a 600 ms debounce as dotted `$set`
  paths, so concurrent section saves cannot clobber each other.
- **Migration**: a device-local plan is adopted into an account only when the
  account plan has never been edited (`touched` is empty); the local copy is
  cleared either way.

Repository split: reads by email, writes by user ID. Every write goes through
`applyUpdate`, which maintains `updatedAt`/`revision` in one place and never
upserts — a write with no prior document is a missing `ensurePlanByUserId` call
and fails loudly.

## Invariants — break these and the fixture breaks

1. **Never round inside the model.** Every figure is full IEEE-754 binary64;
   rounding is a display concern (`src/lib/format.ts`). METHODOLOGY.md §3 warns
   that a rounded intermediate (`0.0032` for the monthly real rate) shifts every
   downstream number. The test suite pins exact doubles, e.g.
   `annualRealYield === 0.03921568627450989`.
2. **Money is stored as BSON double**, not Decimal128 — round-tripping through
   decimal would stop the fixture reproducing to the cent (`db/schema.ts` header).
3. **Arithmetic follows §11's operation order.** Reordering algebraically
   equivalent expressions can move the last cents.
4. **`METHODOLOGY.md` known imperfections are intentional** (nominal/real CPF
   unit mismatch, hand-entered CPF LIFE payout, mixed annual/monthly compounding,
   no tax, perpetuity from 75, deterministic single path…). Changes to them
   belong to a ROADMAP item and must be explicit and opt-in, with the fixture
   updated deliberately.
5. **`ENGINE_VERSION` / `PLAN_SCHEMA_VERSION`** — bump `ENGINE_VERSION`
   (`model/engine.ts`) when a formula changes, `PLAN_SCHEMA_VERSION`
   (`db/schema.ts`) when the stored document shape changes. There are no
   migrations; a shape change needs a backfill plan.
6. **`touched` is the completeness signal.** A field with no `touched` entry is
   still a seeded default, which is exactly what the completeness meter and the
   "still $8,500?" staleness prompts key off. Any write path that changes a value
   must stamp it.
7. **Adding an input field** means updating, in order: the Zod section schema in
   `db/schema.ts`, `DEFAULT_PLAN_INPUTS`, and the `FIELDS` array in
   `plan/fields.ts` (which drives forms, tab completion, the checklist, and the
   free/paid gate). Missing the last one means the field exists but is invisible.

## Conventions

- Biome, **tabs**, single quotes. Run `pnpm check` before finishing.
- `src/routeTree.gen.ts` is generated — never hand-edit; it is excluded from Biome.
- Zod validates at boundaries only: server-function `.validator()`, the
  repository, and `localStorage` reads. The model itself trusts its typed input.
- Comments in this codebase explain *why* (usually citing a METHODOLOGY.md or
  UX.md section) rather than *what*. Match that when editing.
- Chart colors come from the `dataviz` skill's validated categorical palette;
  identity is never colour-alone (see `ScenarioGraph.tsx`).

## Environment

`.env.local` (copy from `.env.example`), read server-side via `process.env`;
only `VITE_`-prefixed vars reach the client.

- `MONGODB_URI` (required), `MONGODB_DB` (defaults to `sgfindash`)
- `CLERK_PUBLISHABLE_KEY` / `CLERK_SECRET_KEY` — **may be left blank locally**;
  the Clerk SDK falls back to keyless mode and auto-provisions a temporary dev
  instance under `.clerk/.tmp/` (gitignored).

`docker-compose.yml` (untracked at time of writing) provides the local Mongo.

## Known gaps

- No payment integration — `subscribeHandler` flips `subscribed` with no charge.
- Tests cover the model only; no component, repository, or E2E tests.
- Cached `results` on the plan document (with `inputsFingerprint` staleness
  checking) are written by the repository but nothing currently populates them —
  the UI always solves client-side.
- Property / other-assets tabs are thin: property is three flat monthly mortgage
  figures, other assets is a single liquid-assets number.
