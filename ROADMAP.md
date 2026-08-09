# Methodology Roadmap

This document is the prioritised roadmap for improving `METHODOLOGY.md` — the calculation
methodology of a single person's Singapore retirement-planning spreadsheet (CPF, SRS, liquid
assets, solved backwards from end-of-life to today). It synthesises 20 canonical proposals
(M1–M20), each scored independently by two agents on feasibility, difficulty, and impact.

**Scope: methodology only, for now.** Everything below is a change to *what is modelled, how it
is modelled, what the inputs are, and how the model is validated*. No screens, onboarding flows,
charts, auth, pricing, or infrastructure decisions appear here — a future, separate product
roadmap will slot in alongside this one, not replace it.

**Baseline:** `METHODOLOGY.md` as it currently stands, including its 12 documented
[Known imperfections](#known-imperfections-coverage), which the source document explicitly says
are "documented, not fixed."

**North star:** every change here is judged by whether it moves the model from "correct for one
30-year-old with $866k liquid assets, a maxed-out MA, no OA balance, a flat $5k mortgage and a
retire-at-45 plan" toward "correct and defensible for an arbitrary Singapore resident."

---

## How to read this

**The three scales** (each averaged from two independent scorers, 1–5):

- **Feasibility** — how checkable/sourceable the underlying facts or math are. 5 = fully public,
  stable, verifiable against an authoritative source (e.g. a published CPF Board figure). 1 =
  invented from scratch with no way to check it.
- **Difficulty** — engineering/design footprint. 5 = a large new subsystem touching most of the
  methodology, with real ongoing maintenance. 1 = a one-line, contained change.
- **Impact** — how much closer this moves the model toward being correct and usable for an
  arbitrary Singapore resident, not just this one fixture persona.

**Scoring provenance:** every feasibility/difficulty score is the average of two independent
scorers who each read the proposal and, where relevant, verified current CPF/SRS/tax figures
against public sources. Per-scorer reasoning is preserved under each item so a future reader can
see *why* a number landed where it did, not just the number. Items are flagged **contested** when
the two scorers' ratings on any single dimension differed by ≥2 points and need a human
tie-break before being treated as settled. In this batch every item's maximum scorer disagreement
was ≤1 — nothing here is contested — but the mechanism is preserved for future scoring rounds;
treat a future `contested: true` item as provisional until a human resolves it.

**Prioritisation rule:** the primary sort key is **impact** — does this make the model more
correct or more usable for an arbitrary resident. Among similar-impact items, higher feasibility
and lower difficulty rank first (quick, checkable wins before slow, disputable ones). This raw
ranking is then overridden wherever it would violate a `depends_on` edge: **a prerequisite is
never scheduled in a later tier than the items that depend on it.** Two items in this roadmap
(M3, M9) were placed in **P0** ahead of where a naive impact/feasibility/difficulty ranking alone
would put a same-tier peer, because of their outsized fan-out into later work — each is flagged
and justified explicitly in its own subsection below, not silently applied.

---

## Summary table

| ID | Title | Impact | Feasibility | Difficulty | Tier | Depends on |
| --- | --- | --- | --- | --- | --- | --- |
| M1 | Versioned statutory & assumption parameter registry, DOB replacing integer age | 4 | 4 | 3 | P0 | — |
| M2 | Fix CPF nominal/real unit mismatch; unit-tagging + no-intermediate-rounding policy | 4 | 3.5 | 3.5 | P0 | — |
| M3 | Full CPF account lifecycle: OA/SA/MA pre-55, RA formation capped at retirement-sum tier | 5 | 4 | 4 | P0 | M1 |
| M9 | Forward month-by-month simulation engine replacing the backward closed-form chain | 4 | 5 | 4 | P0 | — |
| M4 | Derive CPF LIFE payout from RA balance and plan choice, not hand-entered | 5 | 2.5 | 4 | P1 | M3, M1 |
| M5 | Derive CPF contributions from income, age-band allocation, OW/AW ceilings; enforce top-up caps | 4.5 | 4 | 3 | P1 | M3, M1 |
| M7 | SG personal tax module: pre-retirement affordability check + SRS-withdrawal taxation | 5 | 3 | 4 | P1 | M5, M1 |
| M11 | Replace the 75+ perpetuity with a finite horizon and explicit bequest target | 3.5 | 4.5 | 2 | P1 | — |
| M15 | True mortgage amortisation + CPF-OA funding + categorised expense growth + property equity | 4 | 3 | 4 | P1 | M3, M1 |
| M16 | Generalise the fixed 30/45/65/75 age ladder to arbitrary life stages | 4.5 | 4 | 4 | P1 | M1, M3 |
| M6 | Make CPF/SRS residency status (Citizen/PR/Foreigner) a first-class branching input | 3.5 | 4 | 2 | P2 | M5 |
| M8 | Standardise accumulation and drawdown to one (monthly) compounding convention | 2.5 | 5 | 2 | P2 | — |
| M10 | Generalise the solve to any target unknown (savings, retirement age, margin, bequest) | 3 | 4 | 3 | P2 | M9 |
| M13 | Differentiate expected returns by asset pool with an age-based glidepath | 3 | 3 | 2 | P2 | M1 |
| M17 | Model the household as the planning unit, including a survivor scenario | 4 | 3 | 4 | P2 | M16 |
| M18 | Pre-solve input-validation and internal-consistency layer | 3 | 4.5 | 2 | P2 | M1, M15 |
| M19 | Replace the single §10 worked example with a versioned golden-case fixture suite | 2.5 | 4.5 | 2 | P2 | M1 |
| M12 | Distribute the safety margin across phases instead of one 50% lump at retirement | 2 | 3 | 2 | P3 | — |
| M14 | Stochastic (Monte Carlo / historical-bootstrap) return modelling with success probability | 4 | 3 | 4 | P3 | M9 |
| M20 | Deterministic one-factor-at-a-time sensitivity procedure | 2.5 | 5 | 2 | P3 | M19 |

---

## Known imperfections coverage

Every one of `METHODOLOGY.md`'s 12 Known imperfections is traceable to at least one roadmap item.

| # | Known imperfection | Primary item(s) | Also touched by |
| --- | --- | --- | --- |
| 1 | CPF projected nominally, payout quoted in real terms — unit mismatch | **M2** | — |
| 2 | CPF payout is hand-entered, not derived | **M4** | M1 (sourced payout tables), M16 (in-flight/already-drawing users) |
| 3 | Inconsistent compounding conventions (annual accumulation, monthly drawdown) | **M8** | M9 (naturally subsumes it) |
| 4 | Real CPF interest rules not modelled (no extra interest tiers, no OA, no ceilings, no age-based allocation, no FRS/ERS cap) | **M3** | M5 (contribution derivation), M6 (residency branch), M18 (validation) |
| 5 | BHS grows linearly at a flat guess; MA assumed to sit exactly at BHS at 65 | **M3** (RA-formation logic) | M1 (BHS as a versioned, sourced, indexed parameter) |
| 6 | SRS tax ignored (50% taxable at/after statutory retirement age) | **M7** | — |
| 7 | No income/tax/CPF-contribution modelling before retirement; savings figure is an unchecked plug | **M7** | M5 (contribution engine), M9 (structural cause), M10 (solve framing) |
| 8 | Expenses flat in real terms forever; no mortgage amortisation schedule | **M15** | — |
| 9 | 75+ phase is an unstated infinite perpetuity, no terminal age or bequest | **M11** | — |
| 10 | Deterministic single-path 6% return; one safety margin applied at one point | **M14** | M12 (margin distribution), M13 (glidepath), M20 (sensitivity) |
| 11 | Source label says "age of first SRS contribution" but means "age of first SRS withdrawal" | **M7** (relabels the input while deriving the 10-year window from it) | M16 (age-ordering validation) |
| 12 | Mortgage duplicated across three unlinked phase inputs, no consistency check | **M15** | M18 (validation) |

---

## P0 — Foundations

Items every later tier is built on, or that fix the core structural bug the rest of the model is
currently layered on top of. Nothing in P1+ should be implemented against the *current*,
unfixed §2/§3/§4 — it would have to be redone once these land.

### M1 — Versioned statutory & assumption parameter registry, DOB replacing integer age

**Problem.** §2.2's "Current age: 30" is a bare integer while every cohort-dependent legislated
figure the model touches (BHS, BRS/FRS/ERS, CPF LIFE eligibility age, the OW/AW ceilings) is set
on a birth-year or calendar-year cohort basis and changes on a legislated schedule. §2.2 states
these as flat, undated "Facts" with no source citation; §2.1's inflation (2%) and nominal yield
(6%) are bare numbers with no derivation or as-of date. A model keyed on integer age and
unsourced constants can't say which legislated schedule applies to a given person, silently
redefines its own base year on every re-run, and can't detect that a saved projection was solved
against stale rules. Feeds Known imperfections 2, 4, 5, 10.

**Change.** Replace "current age" with date of birth as the canonical input; derive
age-as-of-today from it. Introduce a single `StatutoryParameter`/`AssumptionParameter` registry
keyed by `(name, effective_from, effective_to|null, cohort dimension)`, each row carrying a
value, a source citation (URL + retrieval date), and a category. Register at minimum: CPF
interest floor and extra-interest tiers, BHS, BRS/FRS/ERS, OW/AW ceilings, the CPF Annual Limit,
SRS caps (citizen/PR vs foreigner), CPF LIFE eligibility/start age, the SRS withdrawal-window
rule, plus market assumptions (inflation, nominal yield, safe withdrawal rate) with their own
derivation methodology and review cadence. Every §2 fact resolves by date/cohort lookup instead
of being freehand-entered; every solved projection is stamped with the registry vintage it used.
Any parameter projected beyond today's date must carry an explicit `IndexationAssumption` record
(`{method: flat $/yr | %/yr | CPI-linked | pegged, rate, basis, last-reviewed}`); the reference
implementation must raise loudly, not default to 0% growth, when none is present.

**Why it generalises.** Every user's horizon and birth cohort differ, so the set of legislated
figures applying to them — and how far those figures must be projected into the unknown future —
differs per user. A stranger who only supplies a birth date and CPF balances should get a
defensible first estimate from sourced defaults; two users running the model in different years
must get numbers reflecting the rules genuinely in force then, not one frozen 2026 snapshot.

| Metric | Score | Why |
| --- | --- | --- |
| Feasibility | 4/5 | Statutory figures (BHS, BRS/FRS/ERS, OW ceiling, CPF Annual Limit) are public, sourced, checkable CPF Board/IRAS numbers; the market-assumption and indexation layer is inherently judgment-based, which is what keeps this below a 5. |
| Difficulty | 3/5 | A self-contained versioned lookup/config layer, not a rules engine — every consuming site in §2–§5 swaps a literal for a lookup call; new fixtures are repetitive but not novel. |
| Impact | 4/5 | Correct fix for DOB + dated/cohort-correct constants and unblocks M3, M4, M5, M7, M13, M15, M16, M18, M19 — the largest dependency fan-out of any item — but alone it's a provenance/versioning wrapper, not a calculation fix. |

**Dependencies.** None.

**Risks.** Registry and citation maintenance is an ongoing burden — CPF Board/MOF/Budget
announcements land yearly and URLs rot; without an update process this becomes an elaborate way
to go stale. Indexation methods have no published CPF Board formula for most series and risk
false precision without paired sensitivity analysis. A "defensible" long-run equity return is
contested and window-dependent; the registry must commit to a specific, citable source rather
than hiding the dispute.

**Definition of done.**
- DOB is the only accepted age input; age-as-of-today is derived and tested against at least two
  distinct "run dates" for the same DOB, producing different resolved parameter vintages.
- Registry schema implemented for at minimum: CPF interest tiers, BHS, BRS/FRS/ERS, OW/AW
  ceilings, CPF Annual Limit, SRS caps (citizen/PR vs foreigner), CPF LIFE start age, SRS
  withdrawal-window rule, inflation, nominal yield, safe withdrawal rate — each row carrying
  value + source URL + retrieval date + effective window + cohort dimension.
- No bare statutory or market-assumption literal remains anywhere in §2–§5 of the reference
  implementation; every one resolves via a registry lookup.
- Every solved projection output carries a registry-vintage identifier.
- A parameter accessed beyond its documented window with no attached `IndexationAssumption`
  raises an explicit error in the reference implementation (test: unregistered future access
  throws; it never silently defaults to 0% growth).
- With the registry pinned to values matching the current §10 fixture, §10's figures still
  reproduce to the cent — this proposal must not change any existing fixture output on its own.

---

### M2 — Fix the CPF nominal/real unit mismatch; enforce unit-tagging and a no-intermediate-rounding policy

**Problem.** Per §1, "everything from step 2 onwards is in real (today's) dollars," but §4.1/§4.2
grow SA+MA at a flat nominal 4% with no inflation adjustment, producing a nominal
`$1,377,942.85` balance at 65 that is then sanity-checked against a payout described as "in
today's prices" (Known imperfection 1). This is a symptom of a broader defect: every quantity in
§4–§11 is a bare float with no unit tracking, so the same class of bug can reappear anywhere.
Separately, §3 documents by hand that a rounded `0.0032` literal instead of the full-precision
monthly real rate breaks every downstream figure — but the only defence is a prose comment, with
no general rule or test catching a similarly-rounded intermediate reappearing elsewhere (e.g. in
§4.1's per-year balances, which per §10.2 must carry sub-cent precision).

**Change.** Apply the same Fisher-equation real-rate conversion §3 already uses for the 6% market
yield to CPF's 4%: run §4.1–§4.3 with `r_cpf_real = (1+0.04)/(1+inflation) − 1` and today's-dollar
contribution amounts, so the RA balance is output directly in real dollars, comparable without
adjustment to the real-dollar CPF LIFE payout. Keep a nominal projection as an explicitly-labelled
optional secondary output. Structurally prevent recurrence: every monetary quantity carries a
`{unit: nominal|real, reference_year}` tag; converting nominal↔real or shifting reference year
requires a single named "deflate/inflate" step, never an implicit operation inside a larger
formula. Pair this with a precision policy: full double precision (or ≥10-significant-digit
fixed-point) throughout; no hardcoded decimal literals for derived quantities in spec or
implementation; rounding only at declared display boundaries, never feeding back into a later
calculation; IEEE-754 binary64 stated explicitly as the computational substrate; a regression-test
class asserting every row of §10.2's per-year intermediate table.

**Why it generalises.** Every user's CPF projection spans decades, so the nominal/real wedge
scales with how young the user is today and how far retirement is — worst for exactly the young,
long-horizon planners the app most needs to serve. Every user's projection runs the same
multi-decade compounding loops, so a precision or unit bug invisible at one persona's magnitude
can be far more visible, or differently wrong, at another persona's scale.

| Metric | Score | Why |
| --- | --- | --- |
| Feasibility | 3.5/5 | The Fisher-equation conversion is mechanical, but correctness hinges on an unresolved factual question: whether the hand-entered CPF LIFE payout (§2.4) is quoted nominal or real. Must be verified against CPF Board documentation, not assumed — getting it wrong flips the sign of the fix. |
| Difficulty | 3.5/5 | Bundles three efforts: reworking §4 into real terms, retrofitting nominal/real unit-tagging across §4–§11, and a full-precision/no-intermediate-rounding policy with row-by-row regression tests — more than a one-place formula change, short of a full re-architecture. |
| Impact | 4/5 | Directly fixes Known imperfection 1, whose error scales with years-to-retirement — worst for exactly the young, long-horizon users the app needs to serve. Not a 5 because it's one of several CPF-correctness gaps (FRS/ERS cap, real interest tiers, covered by M3) still needed before the CPF phase is trustworthy on its own. |

**Dependencies.** None (independent of M1, though ideally consumes M1's registry for the
inflation assumption once that lands).

**Risks.** Must confirm whether the CPF LIFE estimator payout (§2.4) is nominal or real before
wiring the comparison. Tagging/precision work is bookkeeping, not a substitute for resolving the
actual CPF real/nominal reconciliation. Without CI-enforced checks, the precision rule will
silently rot back into prose-only guidance exactly as §3's existing warning already has.

**Definition of done.**
- §4.1–§4.3 recomputed under `r_cpf_real`; RA balance at 65 is output in real (today's) dollars by
  default, with the old nominal figure retained as an explicitly labelled secondary output.
- Whether the §2.4 CPF LIFE payout is nominal or real is documented with a cited CPF Board source;
  the comparison direction in §4.3's sanity check is corrected accordingly (or flagged as still
  unresolved if the source is genuinely ambiguous — never silently assumed).
- Every monetary value in the reference implementation carries a `{unit, reference_year}` tag;
  a static/runtime check rejects any arithmetic mixing incompatible tags without an explicit
  deflate/inflate call.
- A test suite asserts every row of §10.2's per-year SA+MA table to the cent using full-precision
  intermediates; a deliberately re-inserted rounded literal (e.g. `0.0032` for `r`) must fail this
  suite.
- §10's existing figures are regenerated under the corrected real-CPF convention and the new
  expected values are pinned as the updated fixture, with the old (nominal) values kept
  side-by-side and labelled "pre-fix, nominal" for traceability.

---

### M3 — Model the full CPF account lifecycle: OA/SA/MA tracking pre-55, RA formation at 55 capped at the chosen retirement-sum tier

**Note on tier placement.** M3's raw scores alone would not obviously separate it from several
P1 items, but its dependency fan-out (M4, M5, M15, M16 all require it) and its impact score (5,
tied for highest of all 20 items) both argue for scheduling it as early as M1. It is placed in P0
ahead of a strict score-only ranking because delaying it would mean M4/M5/M15/M16 in P1 either
stall or get built twice — once against the current single-pot fiction, once against the real
account model.

**Problem.** §4 states "Nothing in OA" and treats SA+MA as one pot compounding at a flat 4%
through both §4.1 and §4.2; §4.3 then fabricates the RA balance as a flat `B_65 − BHS_65`
subtraction at 65, with no reference to the actual mechanism. Special Accounts for members 55+
were closed on 19 January 2025; the RA is actually formed at 55 (not 65) by transferring SA, then
OA if elected, up to the member's chosen retirement-sum tier. Known imperfection 4 names this
directly: "the model assumes the entire $1.13M SA balance can back a CPF LIFE payout, which is
far above the actual Enhanced Retirement Sum." This only works in §10 because the fixture happens
to have a $0 OA balance and an SA balance the exercise never tests against a real cap.

**Change.** Track OA, SA, and MA as separate balances pre-55. Each period, split the gross
mandatory CPF contribution into OA/SA/MA using CPF Board's current age-banded allocation
percentages (via M1's registry, not memorised), apply OA's base interest rate separately from
SA/MA/RA's higher rate, and compute extra-interest tiers from actual per-account balances each
period. At 55, execute an explicit account-transition step: transfer SA into RA up to the
member's chosen retirement-sum tier (a new Decision input — Basic/Full/Enhanced or a custom
amount up to the cohort's ERS cap, with a property-pledge option letting RA be set to BRS if a
pledged property covers the shortfall); move any SA residual to OA; optionally accept an OA→RA
top-up if elected; cap the transfer at the chosen tier and route any excess to OA or MA (if BHS
headroom exists) rather than discarding it or letting it silently back a larger-than-legal CPF
LIFE annuity; leave MA untouched thereafter.

**Why it generalises.** Nearly every CPF member has a nonzero OA balance and, by law, has
contributions split across three accounts every month, so a single-pot model cannot represent
anyone holding savings in OA. For most Singaporeans the ERS cap binds well before their SA
balance reaches this fixture's ~$1.13M outlier level, so a correct general model must decide what
happens to CPF savings above the cap.

| Metric | Score | Why |
| --- | --- | --- |
| Feasibility | 4/5 | SA closure (Jan 2025), the SA→RA transfer mechanism, and current BRS/FRS/ERS figures are verified against CPF Board's own published description and are stable. The extra-interest-tier math per separate account, exact SA-vs-OA transfer priority in edge cases, and property-pledge eligibility need careful sourcing rather than being trivially derivable. |
| Difficulty | 4/5 | Replaces a single-pot model with three tracked accounts, age-banded allocation tables, per-account extra-interest tiering, and an explicit age-55 transition state machine — a new sub-model touching §4 end-to-end plus new versioned data tables, not a contained tweak. |
| Impact | 5/5 | Nearly every CPF member has a nonzero OA and a legally-mandated three-way monthly split; the current single-pot model can't represent the median user. Directly fixes the ERS-cap fabrication in imperfection 4 and unblocks M4 (payout derivation) and M15 (OA-funded mortgage). |

**Dependencies.** M1 (age-banded allocation percentages, BRS/FRS/ERS, and extra-interest
thresholds must come from the versioned registry, not be memorised).

**Risks.** CPF Board's allocation percentages and extra-interest tier thresholds change
periodically and must be stored as versioned, dated tables. Extra-interest math gets more complex
once OA is drawn down for housing mid-year (interacts with M15). The precise transfer
order/priority between SA and OA when funding the RA must be verified against CPF Board's own
description, not inferred. Property-pledge eligibility and the ERS cohort schedule must be
sourced and kept current via M1.

**Definition of done.**
- OA, SA, MA tracked as independent balances for any user below 55, with monthly contribution
  splits following an age-band allocation table sourced from M1.
- Extra-interest tiers computed from actual per-account balances each period (not assumed away).
- An explicit age-55 transition function exists: given pre-55 OA/SA balances and a chosen
  retirement-sum tier (Basic/Full/Enhanced/custom/property-pledge), it produces RA, residual-OA,
  and residual-MA balances, capped correctly at the tier — with a unit test proving that an SA
  balance exceeding the chosen tier does *not* silently overfund RA.
- The existing §10 persona (SA-only, no OA, well above ERS) is re-run through the new account
  model and produces an explicit, visible correction: RA is capped at the chosen tier rather than
  reproducing the old `B_65 − BHS_65` figure verbatim; the delta is documented, not silently
  absorbed.
- At least one new fixture persona with a nonzero OA balance and one with an SA balance above the
  ERS cap at 55 is added (feeds into M19) and its expected RA/OA/MA split is hand-verified or
  cross-checked against a second implementation.

---

### M9 — Replace the backward closed-form chain with a forward month-by-month simulation engine

**Note on tier placement.** No item formally declares M9 as a hard dependency until M10/M14 in
P2/P3, so a pure dependency-graph reading would not force M9 into P0. It is placed here anyway,
promoted ahead of a strict score/dependency ranking, because M7's affordability assertion (P1)
and M15's time-varying mortgage/expense modelling (P1) are far more naturally expressed as
ordinary time-varying inputs to a forward simulation than bolted onto §1's five chained
closed-form formulas. Building M7 and M15 against the current backward chain first and then
rebuilding them on M9 later would duplicate the work; sequencing M9 first avoids that.

**Problem.** §1's solve order chains five closed-form present-value/future-value formulas
backward from age-∞ to today — structurally unable to represent any cash flow that varies within
a phase (a healthcare cost ramp, a lumpy one-off expense, a mortgage that amortises on its own
schedule, CPF rate step-downs at specific ages). It is also opaque to validate: a bug three
formulas deep only shows up in the final PMT — exactly what Known imperfection 7 flags as missing
("the model never checks it is achievable").

**Change.** Build one forward simulation function that steps month-by-month from today to a
terminal age, applying income, CPF contributions, SRS top-ups, investment growth, and
expenses/withdrawals in chronological order, producing an explicit balance trajectory at every
step. "Required monthly savings" becomes a root-find (bisection/Newton's method) on this
simulation's terminal balance. Retain the existing backward closed-form (§4–§9, §11) explicitly
as a regression test: for the flat §10 inputs, the forward simulation must reproduce every figure
to the cent.

**Why it generalises.** Applies to every user whose life doesn't fit the four-flat-phase shape —
a career break, a known-age windfall, a multi-year school-fees window, a mortgage payoff date
misaligned with 65 or 75. A forward simulation absorbs all of these as ordinary time-varying
inputs instead of requiring re-derived algebra per case.

| Metric | Score | Why |
| --- | --- | --- |
| Feasibility | 5/5 | Pure internal-architecture change with no external data dependency; the correctness bar is explicit and mechanically checkable (reproduce §10 to the cent); monthly cash-flow simulation and root-finding on a monotonic terminal-balance function are standard techniques. |
| Difficulty | 4/5 | Replaces the entire solve order (§1, §4–§9, §11) with a chronological engine over ~600–900 monthly steps plus a root-finder wrapper, requiring floating-point care and proof of exact equivalence to the closed-form fixture — a large subsystem, the proposal's own risk section calls it the largest lift in the batch. |
| Impact | 4/5 | Materially helps every user whose life doesn't fit four flat phases (common given amortising mortgages, bonuses, career breaks) and makes the model debuggable step-by-step rather than only at the final PMT. More an enabling/flexibility fix than a correction of a wrong number for the median flat-phase user. |

**Dependencies.** None.

**Risks.** The largest implementation and validation lift of any item here; requires careful
handling of floating-point drift across ~600–900 monthly steps, and must be proven to reproduce
§10 exactly before it can replace the closed-form as the source of truth.

**Definition of done.**
- A forward simulation function exists that steps monthly from today to a configurable terminal
  age, taking income, CPF contributions, SRS top-ups, growth, and expenses/withdrawals as ordinary
  time-series inputs (constant-per-phase inputs are a degenerate special case, not a separate code
  path).
- Given the exact §10 inputs (flat phases), the forward simulation reproduces every figure in
  §10.2–§10.6 to the cent; this reproduction is a standing CI-enforced regression test, not a
  one-time check.
- "Required monthly savings" is computed via root-finding on the simulation's terminal balance and
  matches the closed-form §9.2 answer (`$7,859.22` under current inputs) to the cent.
- At least one worked example demonstrating a within-phase time-varying input (e.g. a lumpy
  one-off expense mid-accumulation) produces a materially different, plausible result that the
  closed-form chain structurally cannot express — documented as a new fixture.

---

## P1 — High-value

Large, mostly-independent-of-each-other correctness and generalisation wins that build directly
on P0. Ordered so that M5 (contributions) precedes M7 (which consumes M5's contribution engine
for the CPF-relief calculation) even though both are nominally same-tier.

### M5 — Derive CPF contributions from income, age-band allocation and OW/AW ceilings; enforce statutory annual top-up caps

**Problem.** §2.2 hardcodes "Monthly compulsory SA contribution = $1,035.77" and "MA = $0.00
(assume MA already maxed)" as flat facts applied unchanged across the entire 15-year accumulation
loop — wrong even for this fixture's subject once they cross an allocation age-band boundary
mid-projection. §2.3 lists "Annual SRS top up = $15,300" and "Annual CPF top up = $8,000" as flat
facts with no ceiling logic, when RSTU cash top-ups are actually capped by the gap between the
current retirement-sum tier and the member's existing RA/SA balance and stop being possible once
that gap closes.

**Change.** Given monthly OW/AW income, employment status, and the OW/AW ceilings (via M1),
compute the gross mandatory contribution, track employee and employer shares separately (the
employee share reduces take-home pay and qualifies for CPF relief, needed by M7), and split it
into OA/SA/MA via M3's age-band allocation, recomputing on every band-boundary crossing.
Self-employed users contribute to MA only. Model each top-up type (RSTU-to-self,
RSTU-to-family-member, MediSave top-up, Voluntary Contribution) with its own annual cap sourced
from M1 (including the CPF Annual Limit), stopping or tapering the top-up once the relevant cap
binds — recomputing the RSTU cap every period as `retirement_sum_tier − RA_balance_t`.

**Why it generalises.** Every Singapore employee's CPF contribution is a function of income and
age, not a personal constant; hardcoding one person's current-year contribution as flat cannot
serve any user with a different income, employment status, or a horizon long enough to cross an
allocation band — nearly everyone. Anyone topping up steadily for years, or starting closer to
their retirement-sum cap than this fixture's outlier user, will hit the top-up ceiling before
their horizon ends.

| Metric | Score | Why |
| --- | --- | --- |
| Feasibility | 4/5 | Income→age-band→OA/SA/MA split and OW/AW ceilings are a deterministic, publicly documented CPF Board computation; the RSTU-cap formula is well-defined and stateful but mechanical. Main soft spots: modelling variable/bonus income and resolving which cap binds first when several top-up types compete. |
| Difficulty | 3/5 | A new income input, employer/employee-share tracking, age-band-crossing logic inside the accumulation loop, and a second stateful sub-model for top-up caps recomputed every period — real new sub-model scope touching §2.2/§2.3/§4.1/§5.1. |
| Impact | 4.5/5 | A structural fix, not a value fix: a single flat contribution figure cannot represent age-band crossing or a top-up cap binding mid-horizon under any manual workaround. Directly targets Known imperfection 7's contribution-side gap for essentially every SG worker whose income differs from the fixture. |

**Dependencies.** M3 (age-band allocation feeds OA/SA/MA split), M1 (OW/AW ceilings, CPF Annual
Limit, top-up caps sourced from the registry).

**Risks.** Requires adding an income input the current input set lacks, without turning this into
a full payroll simulator. OW/AW ceilings and the CPF Annual Limit must be sourced per calendar
year. RSTU/MediSave/VC caps need direct per-year verification from CPF Board/IRAS.

**Definition of done.**
- New income input(s) (monthly OW, annual AW/bonus, employment status) drive a computed gross
  mandatory contribution via OW/AW ceilings looked up from M1 for the applicable calendar year.
- Employee and employer contribution shares are tracked separately; the employee share is exposed
  as a distinct value for M7's CPF-relief calculation.
- Contribution split into OA/SA/MA recomputes automatically when the loop crosses an age-band
  boundary; a test with a 15+ year horizon spanning at least one band boundary shows the split
  changing mid-loop.
- Self-employed status routes 100% of the (capped) contribution to MA only.
- Each of RSTU-to-self, RSTU-to-family, MediSave top-up, and VC is modelled with its own annual
  cap; a test shows the RSTU top-up tapering to zero once `retirement_sum_tier − RA_balance_t`
  closes, rather than continuing past the cap.
- Existing §10 fixture reproduced when income is set to imply exactly `$1,035.77`/mo SA and
  `$0`/mo MA at the fixture's stated age band (i.e. the new derivation is a strict generalisation,
  not a behaviour change, for the original persona).

---

### M4 — Derive CPF LIFE payout from RA balance and plan choice, instead of hand-entering it

**Problem.** §2.4 and Known imperfection 2 state the $2,100 monthly payout is hand-entered from
the CPF LIFE estimator and is not derived: "changing any CPF input does not change the payout."
The CPF projection in §4 exists only as a sanity check, never as the actual source of the number
the rest of the model depends on — the sheet's own single biggest named fidelity gap.

**Change.** Add a Decision input for CPF LIFE plan (Standard / Basic / Escalating). Build a
payout-per-dollar-of-RA function calibrated against CPF Board's published CPF LIFE Payout
Estimator figures for the member's cohort, interpolating between the published BRS/FRS/ERS payout
points for the member's actual capped RA balance (from M3) and chosen plan. Version this
calibration table by cohort year, since CPF LIFE payouts differ by birth cohort and the tables are
periodically revised. Keep a hand-entered override available as an escape hatch for users who
prefer to trust the official estimator directly.

**Why it generalises.** Every user's payout should respond to their own contribution history,
retirement-sum choice, and plan choice, not be typed in by hand from a number only the model's
original author looked up — this blocks the app from being usable by anyone else until fixed.

| Metric | Score | Why |
| --- | --- | --- |
| Feasibility | 2.5/5 | CPF Board publishes only point estimates (BRS/FRS/ERS payout figures) per cohort via its estimator, not the underlying actuarial formula. Any interpolation across balance/plan/deferment age is a proxy for an opaque function, not a derivation — must be validated against multiple published points and clearly flagged as an estimate. |
| Difficulty | 4/5 | A new calibration sub-model (payout-per-RA-dollar function) cross-cut by plan type and birth cohort, validated against multiple published points, plus explicit cohort-versioning that must be revised as CPF Board updates tables — genuine ongoing maintenance beyond the initial build. |
| Impact | 5/5 | The methodology's own named central fidelity gap: today the payout is disconnected from every other CPF input, so any user whose contribution rate, retirement age, or top-ups differ from the fixture gets a silently wrong number unless they manually re-derive it out-of-band. |

**Dependencies.** M3 (capped RA balance at the chosen retirement-sum tier is the input to the
payout function), M1 (cohort-versioned CPF LIFE calibration tables, sourced and dated).
**Sequencing note:** although not formally declared, M4 is far more useful once M5 supplies
realistic contribution-derived RA balances rather than a flat fixture number — recommend
implementing M5 before or alongside M4 even though the dependency graph doesn't require it.

**Risks.** CPF Board does not publish the exact actuarial formula, only point estimates via its
estimator/downloadable tables, so any interpolation approximates an opaque function; must be
validated against multiple published points per cohort and clearly flagged as an estimate, not an
exact CPF-derived figure.

**Definition of done.**
- A payout-per-RA-dollar function exists per plan type (Standard/Basic/Escalating), calibrated
  against at least the BRS/FRS/ERS published payout points for a given cohort, sourced and dated
  via M1.
- Given the fixture's capped RA balance (from M3) and a chosen plan, the function produces a
  payout within a documented, tested tolerance band of the previously hand-entered `$2,100`
  figure for the original persona — or an explicit, justified explanation of the delta if it
  falls outside that band (e.g. because M3's cap now changes the RA balance feeding it).
  Note: the RA-balance input this function consumes may itself change materially once M3's
  ERS cap is enforced — verify the resulting payout against a second independently-computed
  cohort point, not only against the original fixture's number.
- Changing a CPF-affecting input (contribution rate, retirement age, chosen retirement-sum tier)
  now visibly changes the derived payout — the specific defect named in Known imperfection 2 no
  longer reproduces.
- A hand-entered override path still exists and is exercised by at least one fixture.
- The calibration table's cohort-year, source URL, and retrieval date are recorded and surfaced
  alongside any output derived from it.

---

### M7 — Add a Singapore personal tax module: pre-retirement affordability + SRS-withdrawal taxation

**Problem.** Known imperfection 7: there is no income, tax, or CPF-contribution modelling before
retirement, so §9.2's solved monthly savings figure is an unconstrained plug never checked against
what the household actually earns. Symmetrically, Known imperfection 6: SRS tax is ignored
post-retirement — "the model treats the $8,700.35/mo withdrawal as fully spendable" — when 50% of
SRS withdrawals at/after the statutory retirement age are taxable (or a 5% penalty plus 100%
taxable if taken early), and the 10-year withdrawal window is treated as a fixed constant rather
than derived from the existing "age of first withdrawal" input, which Known imperfection 11 notes
is itself mislabeled in the source as "age of first SRS contribution."

**Change.** Add a gross-income input per household member with growth/bonus assumptions and
zero-income periods. Compute taxable income = gross − CPF relief (employee share only, from M5) −
SRS relief (capped by residency status per M6) − other standard reliefs, apply the progressive
resident/non-resident tax table sourced from M1, and assert per accumulation-phase year that
required savings + top-ups + mortgage + expenses ≤ net disposable income, surfacing an explicit
feasible/infeasible flag. Using the same tax-bracket computation, mark 50% of each SRS withdrawal
at/after statutory retirement age as chargeable income; model the alternate 5%-penalty/100%-taxable
early-withdrawal branch; derive the 10-year window from the existing (relabeled) "age of first
withdrawal" input.

**Why it generalises.** This is the largest correctness gap for an arbitrary user: without an
affordability check the model is only ever a solved-for number disconnected from reality; SRS tax
treatment and the withdrawal clock are statutory rules applying identically to every SRS holder,
materially changing net spendable retirement income for most people.

| Metric | Score | Why |
| --- | --- | --- |
| Feasibility | 3/5 | SG's progressive resident tax table and CPF/SRS relief mechanics, and the SRS 50%-taxable / 5%-penalty rules, are published and stable for a given year. The affordability half requires decades of gross-income, bonus, and career-gap assumptions the user often won't know and reasonable people would set differently. |
| Difficulty | 4/5 | A progressive tax engine with multiple reliefs, a residency-status branch, a per-year affordability assertion spanning the whole accumulation phase, and a separate SRS-withdrawal tax/penalty branch — a genuinely large new sub-system touching §5.3, §7, §9.2. |
| Impact | 5/5 | Arguably the single largest correctness gap named in the document: the required-savings figure is never checked against real income (imperfection 7), and SRS withdrawals are treated as fully spendable when half is taxable for every SRS holder (imperfection 6). Both apply to virtually all users. |

**Dependencies.** M5 (employee-share CPF contribution feeds CPF relief), M1 (tax brackets and
reliefs sourced and dated).

**Risks.** Income tax rules are genuinely complex; an incomplete model could report "feasible"
when real net income is lower than modelled, so the set of reliefs actually modelled must be
stated explicitly. The mechanical SRS clock/penalty rules should land as explicit surfaced line
items even before the full bracket table exists.

**Definition of done.**
- A gross-income input (with growth/bonus assumption and zero-income-period support) exists per
  household member.
- Taxable income is computed as gross − CPF relief (from M5's employee share) − SRS relief
  (capped per M6's residency status) − an explicitly enumerated, documented list of "other
  reliefs actually modelled" (anything not on the list is stated as out of scope, not silently
  assumed zero-effect).
- The progressive resident tax table is applied via an M1 lookup for the relevant year; a test
  reproduces at least two known correct tax-payable figures for hand-verifiable incomes.
- Per accumulation-phase year, the model asserts `required_savings + top-ups + mortgage + expenses
  ≤ net_disposable_income` and surfaces an explicit feasible/infeasible flag (not a silent plug);
  a fixture demonstrates the infeasible branch triggering for an income too low to support the
  fixture's target savings rate.
- 50% of each SRS withdrawal at/after statutory retirement age is marked chargeable income and
  taxed via the same bracket computation; the early-withdrawal branch (5% penalty + 100% taxable)
  is implemented and tested.
- The 10-year SRS withdrawal window is derived from the relabeled "age of first withdrawal" input,
  not hardcoded; Known imperfection 11's label is corrected in the spec and reference
  implementation.

---

### M16 — Generalise the fixed age ladder (30/45/65/75) to arbitrary life stages

**Problem.** §1's four-phase diagram and every formula from §4 through §9 hard-code
`current_age(30) < retirement_age(45) < 65 < 75` and assume the user has touched neither the
retirement sum nor CPF LIFE yet. This breaks for anyone current age ≥ 55, anyone already drawing
CPF LIFE (payout can legally start 65–70 with a deferment bonus), and anyone whose target
retirement age is at or before their current age. It also treats 65 and 75 as universal constants
when 65 is a flexible 65–70 payout-start choice and 75 is an arbitrary 10-year SRS drawdown
window, not a legislated boundary.

**Change.** Replace the fixed 65/75 constants with a per-user CPF LIFE payout-start-age input
(default 65, valid 65–70) adjusting the payout for the deferment bonus (verify the exact per-year
deferment adjustment against current CPF Board figures at implementation time; only an
approximate "~7%/year, up to ~35% at 70" figure is public, not an exact per-cohort formula).
Branch §4 on current age: below 55, keep M3's accumulate-then-transfer logic; at or above 55, take
an entered/actual RA balance (bounded by the cohort's BRS/FRS/ERS from M1) and skip accumulation;
at or above payout-start age, take an entered CPF LIFE payout as fact and skip projection. Allow
`retirement_age == current_age` (already retired), and validate age ordering with an explicit
branch rather than formulas that silently produce negative loop counts for out-of-order ages.

**Why it generalises.** As written the model cannot run at all for anyone who isn't simultaneously
younger than their own retirement age, 65, and 75 today — excluding every near-retiree and every
already-retired user, arguably the segment most likely to want a retirement-planning tool.

| Metric | Score | Why |
| --- | --- | --- |
| Feasibility | 4/5 | BRS/FRS/ERS figures and the general 65–70 deferment window are published and stable; the branching logic is groundable. The exact per-year deferment adjustment and how to reconcile an entered actual RA/payout for in-flight users need a defensible but disputable modelling choice. |
| Difficulty | 4/5 | A restructuring across nearly the whole model (§1, §4, §5, §7–§9) with three new age-branches, input validation for age ordering, and a dedicated regression fixture per branch — substantially larger than a formula tweak. |
| Impact | 4.5/5 | Excludes a real, plausibly large segment (55+, near-retirees, already-retired) from running the model at all (negative loop counts) — a hard blocker for that population and squarely in conflict with the "ALL Singapore users" goal. Unlike M4, the model already works for younger users whose ages happen to satisfy the current ordering, so it's not a universal blocker. |

**Dependencies.** M1 (BRS/FRS/ERS cohort caps, CPF LIFE deferment schedule), M3 (below-55
accumulate-then-transfer logic that the branch falls back to).

**Risks.** Each new age branch is a new code path needing its own worked-example regression
fixture (feeds M19); without that, the "documented, not fixed" discipline of this file degrades
into undocumented special cases.

**Definition of done.**
- A CPF LIFE payout-start-age input (65–70, default 65) exists and adjusts the derived (or
  hand-entered) payout for the deferment bonus, with the exact adjustment figure cited to a
  verified CPF Board source.
- §4 correctly branches on current age into three states: below 55 (accumulate then transfer),
  55 to payout-start age (entered/actual RA balance, no further accumulation), at/above
  payout-start age (entered payout, no projection) — each with its own passing fixture.
- `retirement_age == current_age` no longer errors or produces a negative loop count; a fixture
  exercises "already retired today."
- Age-ordering validation rejects (with an explicit error, not silent nonsense output) any input
  combination where ages are out of the required order, tested against at least one deliberately
  invalid combination.
- At least three new fixture personas (55+, already-drawing-CPF-LIFE, retiring-after-65) are added
  and pass, feeding into M19's suite.

---

### M15 — True mortgage amortisation with CPF-OA funding, categorised expense growth, and property equity as a retirement asset

**Problem.** Known imperfections 8 and 12: the mortgage is three independent flat constants with
"no consistency check between them" and no representation of an actual loan. All living expenses
are one flat real number applied identically from age 30 to infinity, silently assuming 0% real
growth even for healthcare — a category that plausibly grows faster than general inflation in
exactly the phase (75+) this model is meant to fund correctly. Additionally, this user pays their
mortgage entirely from cash outside CPF, and the model has no representation of the property
itself as an asset: most Singaporean homeowners fund some or all of a mortgage from OA, and a
large share of SG retirees use CPF Board/HDB schemes (Lease Buyback Scheme, Silver Housing Bonus —
verified current schemes) to monetise home equity as retirement income, none of which the model
can express even as an option.

**Change.** Replace the three flat mortgage inputs with a single sub-model: outstanding
principal, interest rate, and remaining tenure as of today, computing the standard level-payment
amortisation `PMT = P × i/(1−(1+i)^(−n))` and deriving its own payoff date. Add a
mortgage-funding-source input (cash / OA / mixed) so a CPF-funded mortgage debits OA monthly
(feeds M3). Split "monthly expenses" into named categories (core living, healthcare/insurance)
each with its own real growth-rate input (core at 0% real by default, healthcare at an explicit
positive real escalation sourced via M1). Add a property-value input net of outstanding mortgage
as a distinct household asset, with a Decision input for whether/when to monetise that equity
(Lease Buyback Scheme, Silver Housing Bonus right-sizing, or plain sale-and-downsize), feeding the
proceeds into the relevant retirement-phase cash flow or RA top-up.

**Why it generalises.** Every SG homeowner has a mortgage with a payoff date that rarely lands on
65 or 75, and every retiree faces real medical cost growth over a 30–75+ year horizon; treating
both as flat constants is wrong for essentially all users. Property (predominantly HDB) equity is,
for most Singaporean retirees, a primary and government-facilitated retirement-funding lever — a
model with zero representation of it cannot claim to be usable for the median homeowning
Singapore resident.

| Metric | Score | Why |
| --- | --- | --- |
| Feasibility | 3/5 | Amortisation and treating net property value as an asset are fully deterministic and checkable. A defensible healthcare real-growth rate is a genuinely disputable assumption, and Lease Buyback/Silver Housing Bonus payouts depend on unit-specific HDB valuation and eligibility rules the user typically won't know precisely. |
| Difficulty | 4/5 | Bundles four distinct sub-models — amortisation schedule, CPF-OA mortgage funding (coupled to M3), categorised expenses with independent growth rates, and property equity plus government monetisation schemes — each needing its own inputs, defaults, and validation. |
| Impact | 4/5 | Mortgage and expenses are universal inputs and the flat-constant treatment (imperfections 8, 12) is wrong for essentially every homeowner; property is also the dominant SG retirement asset for most residents. The monetisation-scheme piece is additive beyond the stated known imperfections rather than fixing a flagged core flaw, which keeps this at 4 rather than 5. |

**Dependencies.** M3 (CPF-OA mortgage funding debits the OA balance M3 tracks), M1
(healthcare-escalation rate, Lease Buyback/Silver Housing Bonus parameters, sourced and dated).

**Risks.** Adds real input surface (loan terms, healthcare escalation rate, property value and
monetisation plan) that must be defaulted sensibly and clearly flagged as assumption, not fact.
The healthcare-ramp component is naturally expressed once M9 exists and is awkward without it.
Lease Buyback / Silver Housing Bonus payout formulas and eligibility ages are periodically revised
and must be sourced and dated via M1, not hardcoded.

**Definition of done.**
- Mortgage is represented as `{principal, rate, tenure}` as of today; `PMT` and payoff date are
  derived, not entered; a fixture shows the payoff date landing at an arbitrary age (not
  necessarily 65 or 75) and expenses correctly dropping to zero mortgage payment from that point
  forward.
- A mortgage-funding-source input (cash/OA/mixed) correctly debits OA in M3's account model when
  set to OA or mixed; a fixture demonstrates OA balance declining faster under OA-funding than
  under cash-funding for otherwise identical inputs.
- Expenses are split into at least two categories (core, healthcare/insurance) with independently
  configurable real growth rates; a fixture shows total real monthly expenses at 75+ differing
  from total real monthly expenses at 65 when healthcare escalation is nonzero — the flat-forever
  assumption no longer reproduces unless the growth rate is explicitly set to zero.
- A net property-value input exists as a distinct household asset; at least one monetisation path
  (sale-and-downsize at minimum; Lease Buyback/Silver Housing Bonus if sourced) is modelled and
  its proceeds are traceable into a specific retirement-phase cash flow or RA top-up in a fixture.
- Known imperfections 8 and 12 no longer reproduce against the updated fixture: the three
  mortgage phases are consistency-checked (monotonic non-increase toward zero) rather than
  independently free-floating.

---

### M11 — Replace the 75+ perpetuity with a finite horizon and an explicit bequest target

**Problem.** Known imperfection 9: §6 treats age 75 onward as a perpetuity — never touch
principal, live off a fixed withdrawal rate forever — an implicit, unstated infinite bequest that
cannot represent "spend down to zero by 95" or "leave $500k to my children." There is no terminal
age anywhere in the model.

**Change.** Add a terminal age (a new §2.3 Decision, e.g. informed by SG life-expectancy-at-65
data, with user override) and a bequest amount (default $0). Replace §6's perpetuity with the
present-value-of-annuity-plus-target form already used in §7/§8:
`NW_75 = bequest/(1+r)^M + monthly_expenses_75 × (1 − (1+r)^(−M))/r`, where
`M = 12 × (terminal_age − 75)`. Keep the perpetuity as an explicitly selectable mode (the
infinite-horizon limit) for users who want to preserve capital indefinitely, with
finite-horizon-with-bequest as the default.

**Why it generalises.** Nearly every real retiree plans to spend down some principal rather than
preserve it forever; a perpetuity-only model systematically overstates the required nest egg at
75 for the majority of users and gives none of them a way to state their bequest intent.

| Metric | Score | Why |
| --- | --- | --- |
| Feasibility | 4.5/5 | Pure arithmetic reusing the PV-of-annuity-plus-target form already implemented in §7/§8; terminal age and bequest are new Decision inputs, not external facts to look up. SG life-expectancy-at-65 data exists to inform a sensible default, though the exact default (which percentile/margin) is itself a modelling judgment call. |
| Difficulty | 2/5 | A contained, localised change to §6 copying a formula pattern already used elsewhere in the same document; two new inputs, a mode toggle (perpetuity vs. finite), and tests for both branches. |
| Impact | 3.5/5 | Almost no real retiree wants a literal never-touch-principal perpetuity, and NW_75 propagates through every later phase to the final monthly-savings figure. Not a 5 because the existing perpetuity is a known, conservative-by-construction simplification (overstates the target) rather than a wrong-direction, misleading answer. |

**Dependencies.** None.

**Risks.** Choosing a sensible default terminal age/mortality assumption is itself a judgment call
that could understate longevity risk if set too low — a bad default is a new failure mode the
(conservative-by-construction) perpetuity didn't have.

**Definition of done.**
- Terminal age and bequest amount exist as new §2.3 Decision inputs, with a documented,
  cited-if-possible default terminal age (state "verify current SG life-expectancy-at-65 figure"
  if not independently confirmed).
- The finite-horizon formula reproduces the existing perpetuity's `$1,440,000.00` NW_75 figure
  exactly in the limit as terminal age → ∞ (or bequest/withdrawal-rate mode is selected), proving
  the new form is a strict generalisation.
- A fixture with a finite terminal age (e.g. 95) and zero bequest produces a materially lower
  NW_75 than the perpetuity default, and a fixture with a nonzero bequest produces a NW_75 between
  the zero-bequest and infinite-perpetuity values — both mechanically verified.
- Mode toggle (perpetuity vs. finite-with-bequest) is explicit in the input set, not inferred.

---

## P2 — Depth

Meaningful but narrower-scope, higher-difficulty, or lower-priority-relative-to-P1 items. All
respect their P0/P1 prerequisites landing first.

### M17 — Model the household as the planning unit, including a survivor scenario

**Problem.** All of §2 models exactly one person: one CPF SA/MA balance, one SRS account, one set
of expenses/mortgage/insurance. There is no way to represent a spouse's separate CPF/SRS/income,
no rule for splitting shared vs individual expenses, and no treatment of what happens to household
cash flow and CPF LIFE income when one member dies.

**Change.** Introduce a household with 1..n adult members, each carrying their own age/DOB,
SA/MA/OA balances, BHS, and own SRS account (SRS is individual and non-transferable), each
producing an independent CPF LIFE payout via M3/M4. Keep expenses/mortgage/insurance as
household-level items but make the shared-vs-individual split explicit. Add dependants (children,
elderly parents) as a bounded-duration expense stream. Add a survivor scenario: when the first
member reaches an assumed death age, recompute phase net-worth needs with that member's CPF LIFE
payout removed and household expenses reduced by an explicit (not zero) factor.

**Why it generalises.** Couples and households with dependants are the majority configuration for
people who build retirement plans, not single adults with no dependants; without this the model
cannot be used by most families, only unattached individuals.

| Metric | Score | Why |
| --- | --- | --- |
| Feasibility | 3/5 | Individual mechanics (each spouse's own CPF/SRS/BHS) are well-documented and correct to model independently. The survivor scenario — an assumed death age, a "not zero" expense-reduction factor, dependant durations — has no published, checkable answer; it requires actuarial or heuristic judgment calls reasonable planners would set differently. |
| Difficulty | 4/5 | Turns a single-actor model into a multi-member one with independent per-member CPF/SRS/age state, a shared-vs-individual expense split, bounded dependant streams, and death-triggered re-solving of every downstream phase — a large, cross-cutting restructuring. |
| Impact | 4/5 | Couples and households with dependants are a large share of real retirement planners, and the model currently has zero mechanism for a second person's CPF LIFE payout or shared costs — a structural exclusion. Stops short of 5 because a single-adult mode remains a legitimate, correctly-answerable subset even before this ships. |

**Dependencies.** M16 (per-member age-ladder branching must already generalise before it can be
replicated per household member).

**Risks.** Survivor/mortality modelling can spiral into a mini-actuarial model (correlated
mortality, which spouse dies first) if not bounded; a defensible simplification should be chosen
explicitly rather than left implicit. Risk of double-counting a CPF LIFE bequest/premium refund
on death.

**Definition of done.**
- Household model supports 1..n adult members, each with independent DOB, OA/SA/MA/RA state, BHS,
  SRS account, and CPF LIFE payout (each producing its own value via M3/M4).
- Shared vs. individual expense classification is an explicit input, not inferred; a fixture with
  2 members and at least one dependant produces a correctly summed household cash-flow.
- A survivor scenario is implemented with an explicit, documented assumed-death-age input per
  member and a stated (nonzero, cited-as-a-judgment-call) household-expense reduction factor; a
  fixture demonstrates the recomputed net-worth requirement after the first member's assumed
  death, with that member's CPF LIFE payout correctly removed from the post-death cash flow.
- A single-adult household (n=1) reproduces the existing single-person model's fixture outputs
  exactly — proving this is a strict generalisation, not a behaviour change for solo users.

---

### M6 — Make CPF/SRS residency status a first-class branching input

**Problem.** Nothing in §2 asks about citizenship or PR status. §2.3's SRS cap and the entire CPF
projection in §4 silently assume a Singapore citizen with full CPF membership and standard
contribution rates from day one, omitting CPF-for-PRs and CPF-for-non-citizens entirely.

**Change.** Add a residency-status input with at minimum: Citizen, PR (1st/2nd/3rd year+), and
Foreigner/Employment-Pass holder (not a CPF member). Branch M5's contribution engine on it: PR
1st/2nd-year contributions use the graduated employer/employee rate schedule instead of the
standard age-band table, capturing the Full-Employer/Graduated-Employee vs Graduated/Graduated
election explicitly rather than inferring it. Foreigner/non-member users skip the CPF phase
entirely — no SA/MA/RA, no CPF LIFE payout — so retirement income for 65+ comes solely from SRS
and liquid assets. Differentiate the SRS annual contribution cap by status (lower for
Citizen/PR, substantially higher for Foreigners — verify current figures at implementation time).

**Why it generalises.** Singapore's resident population includes a large PR and foreign-employment-pass
segment with genuinely different CPF membership and contribution mechanics; omitting this branch
makes the tool unusable, not merely imprecise, for a large fraction of Singapore-resident users.

| Metric | Score | Why |
| --- | --- | --- |
| Feasibility | 4/5 | PR graduated CPF rates and the SRS cap split by status are published, stable CPF Board/IRAS figures. The one real complication — the Full/Graduated vs Graduated/Graduated employer-employee election is a joint choice, not a pure function of tenure — is correctly handled by making it an explicit input rather than an inferred one. |
| Difficulty | 2/5 | Layered on M5's contribution engine, this is new inputs (residency status, PR grant date, election choice) plus a branching lookup table and a foreigner short-circuit path — a contained addition, not a new sub-model in its own right. |
| Impact | 3.5/5 | PRs and non-CPF-member foreigners are a substantial, genuinely distinct segment of Singapore residents for whom the current model silently applies wrong contribution mechanics or a nonexistent CPF LIFE payout — a real correctness gap, though not "most" users since citizens remain the majority. |

**Dependencies.** M5 (residency status branches the contribution engine M5 builds).

**Risks.** PR graduated-rate elections are a joint employer-employee choice, not solely a function
of residency status/tenure — the input model must capture the elected option explicitly, or it
will misstate contributions for PRs whose employer opted into full rates early.

**Definition of done.**
- Residency status input exists (Citizen / PR 1st / PR 2nd / PR 3rd+ / Foreigner-non-member) plus
  an explicit F/G-vs-G/G election input for PR 1st/2nd year.
- M5's contribution engine branches correctly on status: PR graduated rates apply for years 1–2,
  full rates from year 3; a fixture demonstrates the graduated-rate contribution differing from
  the standard-rate contribution for an identical income.
- Foreigner/non-member status skips CPF entirely (no SA/MA/RA/CPF LIFE payout produced) and
  retirement income for 65+ is computed from SRS and liquid assets only; a fixture proves this.
- SRS annual cap differs correctly by status (citizen/PR vs. foreigner) using figures sourced and
  dated via M1.

---

### M18 — Add a pre-solve input-validation and internal-consistency layer

**Problem.** The model accepts any input combination and silently produces a number. Known
imperfection 12's three unlinked mortgage inputs have no check that they form a sane schedule;
§4's stated assumption "MA is always maxed out at BHS" is never checked against actual inputs
(consistent by luck today); nothing checks retirement_age > current_age, withdrawal_rate > 0, or
that top-ups stay within statutory caps.

**Change.** Add a validation pass before the solve, producing hard errors that block a solve
(retirement age ≤ current age, negative safety margin, non-positive withdrawal rate) and soft
warnings that let the solve proceed but flag it (MA_0 ≠ BHS_now, a later-phase mortgage exceeding
an earlier one, top-ups exceeding the statutory cap looked up from M1). Consolidate the mortgage
inputs into M15's single schedule, validated for monotonic non-increase toward zero.

**Why it generalises.** Arbitrary users will hold inconsistent inputs — over-cap top-ups, an MA
balance that doesn't match "maxed out," a retirement age past their own horizon — and every one of
them needs the model to catch that before returning a confidently wrong figure, not just the one
persona whose inputs happen to be consistent by construction.

| Metric | Score | Why |
| --- | --- | --- |
| Feasibility | 4.5/5 | Every proposed check is a simple, well-defined inequality or cross-reference over already-known or already-input quantities (age ordering, sign checks, MA vs BHS, statutory cap lookups) — fully specifiable and testable with no external ambiguity. |
| Difficulty | 2/5 | A validation pass over existing inputs is inherently contained — mostly boolean checks and comparisons — though it depends on M1's cap lookups and M15's mortgage consolidation existing first. |
| Impact | 3/5 | Real users will supply messy, inconsistent, or stale data (the single-persona fixture is consistent by luck); without validation the model silently returns a confidently wrong figure. Catches bad inputs rather than fixing any inaccuracy in the underlying financial mechanics. |

**Dependencies.** M1 (statutory cap lookups), M15 (single consolidated mortgage schedule to
validate).

**Risks.** Warnings that are too aggressive create alarm fatigue and get ignored; the hard-error
set must stay limited to structurally impossible inputs, with everything merely unusual routed to
warnings.

**Definition of done.**
- A validation pass runs before every solve and blocks it with a hard error for: retirement_age ≤
  current_age (post-M16, only where no explicit "already retired" branch applies), negative safety
  margin, non-positive withdrawal rate.
- Soft warnings (solve proceeds, output flagged) fire for: MA_0 ≠ BHS_now at the resolved
  registry vintage, a later mortgage phase exceeding an earlier one, any top-up exceeding its
  statutory cap from M1.
- M15's mortgage schedule is validated for monotonic non-increase toward zero; a fixture with a
  deliberately inconsistent mortgage schedule (a later phase higher than an earlier one) produces
  the expected warning, not a silent pass-through.
- At least one fixture per hard-error condition proves the solve is blocked (not merely warned)
  and one per soft-warning condition proves the solve completes with the flag surfaced.

---

### M10 — Generalise the solve to any target unknown (savings, retirement age, safety margin, bequest)

**Problem.** §9.2 always solves for exactly one variable — monthly savings — with retirement_age
always fixed, and has no bounds handling: a solved PMT ≤ 0 or implausibly large has no defined
behaviour. §1 frames the model's only question as "how much do I need to save per month to retire
at my target age," but many users instead want the inverse: given what I can save, what is the
earliest age I can retire?

**Change.** Reformulate the solve as a general procedure over exchangeable unknowns {monthly
savings, retirement age, safety margin, terminal bequest}, solving for any one given the other
three, using the same formula (or M9's root-find). For the retirement-age unknown, implement a
bounded search over integer ages with an explicit feasibility/monotonicity check (age-band and
cohort-schedule discontinuities once M1/M3/M16 land mean `target_NW(age)` may not be monotonic).
Define what happens when a solved PMT is ≤ 0 ("target already met") or when no combination
satisfies the target within a reasonable range.

**Why it generalises.** Every user's actual planning question varies — some fix savings and want
a retirement age, others fix the age and want a savings rate, others want a bequest they can
afford — and a solver that only supports one direction, or silently mishandles a surplus, cannot
serve any user whose question doesn't match this document's one framing.

| Metric | Score | Why |
| --- | --- | --- |
| Feasibility | 4/5 | A well-defined numerical problem (root-finding/bounded search) built on the existing closed-form formulas; `target_NW(age)` may not be monotonic once schedule discontinuities exist, but a bounded/exhaustive search over integer ages sidesteps this without needing anything unpublished. |
| Difficulty | 3/5 | Requires restructuring the solve to support multiple exchangeable unknowns, bounds/feasibility handling, and monotonicity checks — a real sub-model restructuring on top of its dependency on M9. |
| Impact | 3/5 | Broadens which planning question the tool can answer but does not correct any wrong output for users whose question already matches the current framing — valuable but secondary to fixes that repair incorrect numbers. |

**Dependencies.** M9 (the exchangeable-unknowns solve is implemented as repeated invocations of
the forward simulation's root-find).

**Risks.** Risks over-engineering into a combinatorial general-purpose solver when only one or two
additional solve-directions are actually needed. Retirement-age inversion needs an explicit
correctness argument once schedule discontinuities exist, not an assumed single root.

**Definition of done.**
- The solve accepts any one of {monthly savings, retirement age, safety margin, terminal bequest}
  as the unknown, with the other three as fixed inputs, and returns a numerically consistent
  answer for each of the four directions on the existing §10 fixture (solving for savings
  reproduces `$7,859.22`; solving for retirement age given that savings rate reproduces
  age 45; etc.).
- A solved PMT ≤ 0 is explicitly labelled "target already met," not returned as a raw negative
  number.
- Retirement-age search is a bounded integer search with an explicit feasibility check; a fixture
  demonstrates correct behaviour (a defined, documented result — found age, or explicit
  "infeasible within bounds") even when `target_NW(age)` is deliberately made non-monotonic by the
  test.
- "No combination satisfies the target within range" is a defined, tested output state, not an
  unhandled exception or silent wrong answer.

---

### M13 — Differentiate expected returns by asset pool with an age-based glidepath

**Problem.** §2.1 sets a single "annual investment yield (nominal) = 0.06" applied uniformly to
SRS accumulation, SRS drawdown, and liquid-asset accumulation/drawdown alike, with no way to
express that returns depend on asset allocation and that allocation conventionally becomes more
conservative through retirement.

**Change.** Replace the single flat yield with explicit per-asset-class expected real return
inputs (equity, bond), sourced and versioned via M1, and an age-indexed allocation schedule
(accumulation, early-retirement, late-retirement weights), computing each phase's blended yield as
the weighted average of the applicable allocation. CPF's own rate (handled by M3) is unaffected —
this only concerns the market-asset (SRS/liquid) yield; CPF Investment Scheme (CPFIS)-invested CPF
savings are explicitly out of scope (see Non-goals).

**Why it generalises.** Different users hold genuinely different portfolios and are at different
points in their own accumulation/decumulation timeline; a single hardcoded 6% gives every user the
same answer regardless of their actual investment policy, the single most direct lever most users
control.

| Metric | Score | Why |
| --- | --- | --- |
| Feasibility | 3/5 | There is no official or stable "correct" long-run equity/bond real return or age-based glidepath weighting — a genuine assumptions-reasonable-people-would-dispute case, explicitly contested and window-dependent. |
| Difficulty | 2/5 | The chained closed-form formulas already consume a single symbolic `r`/`R` computed once in §3; this only needs to make that computation phase-dependent — a contained substitution with new inputs, not a restructuring. |
| Impact | 3/5 | A single flat 6% nominal yield applied identically across phases is unrealistic and worth fixing, and investment policy is a lever every user controls differently. But it's a refinement to the precision of one input rather than a structural gap — a reasonably chosen blended flat rate is not wildly wrong the way a missing income model is. |

**Dependencies.** M1 (per-asset-class expected returns and the age-indexed allocation schedule are
sourced and versioned assumptions).

**Risks.** Adds several new assumption inputs that are themselves estimates and could read as
false precision if not clearly labelled as user-adjustable assumptions with transparent,
documented defaults.

**Definition of done.**
- Per-asset-class (equity, bond) expected real return inputs exist, sourced and versioned via M1,
  with an explicit derivation methodology and as-of date documented (not a bare number).
- An age-indexed allocation schedule (at minimum: accumulation / early-retirement /
  late-retirement weights) exists and is user-overridable.
- Each phase's blended yield is computed as the weighted average of the applicable allocation; a
  fixture shows the blended yield changing at a phase boundary as allocation shifts.
- With the allocation schedule set to 100% equity at the previously-implied blended rate matching
  the fixture's 6% nominal assumption, §10's figures still reproduce to the cent — proving this is
  a strict generalisation of the flat-yield case.
- CPFIS and CPF's own rate are explicitly untouched by this change; a note in the implementation
  states this is out of scope.

---

### M19 — Replace the single §10 worked example with a versioned golden-case fixture suite

**Problem.** §10 is explicitly "the regression fixture," but it is one persona that bakes in
nearly all 12 known imperfections into its expected values. It exercises none of the code paths
that matter for other users: nonzero OA, already-55-with-locked-FRS, above-ERS-cap, retiring after
65, self-employed with no compulsory SA contribution.

**Change.** Build a fixture directory of at least 5 golden personas: (a) the existing §10
baseline, kept verbatim and tagged "legacy/pre-generalisation"; (b) a with-OA saver below FRS at
55; (c) a saver above the ERS cap at 55; (d) someone already past 65 today; (e) someone retiring
after 65; (f) a self-employed person with zero compulsory CPF contribution. Each fixture pins its
full input set, the M1 registry vintage, the methodology version, and expected output to the cent.
CI reproduces every fixture exactly on every change; any diff requires an explicit, reviewed
change to that fixture file. At least one fixture is cross-checked by an independent second
implementation or hand calculation.

**Why it generalises.** Correctness for "an arbitrary Singapore resident" cannot be tested by one
persona. A suite spanning the actual variation in CPF/SRS circumstances is the only way to know a
methodology change hasn't broken users the original fixture never exercised.

| Metric | Score | Why |
| --- | --- | --- |
| Feasibility | 4.5/5 | This is a testing/construction task, not a disputed-fact problem: fixture inputs are simply constructed, and expected outputs are computable once the underlying methodology (notably M3) exists — no unpublished or unknowable data required, only careful bookkeeping and a cross-check. |
| Difficulty | 2/5 | Building and pinning 5–6 persona fixtures with CI reproduction is a contained engineering task once the methodology it exercises already exists; the ongoing maintenance burden is real but the initial build is mechanical. |
| Impact | 2.5/5 | Valuable and arguably a prerequisite for trusting any generalisation work, but it computes no number more correctly for any user by itself — its value is entirely in catching regressions once substantive fixes (M3, M7, M15) land. |

**Dependencies.** M1 (registry vintage is part of each fixture's pinned identity). In practice
several personas (above-ERS-cap, already-55, self-employed) also require M3/M5/M16 to exist to
have a correct expected value, even though those aren't declared as formal dependencies here —
build those fixtures only once the corresponding methodology item has landed.

**Risks.** Fixture-suite maintenance cost grows with persona count; if expected values are only
ever generated by the reference implementation itself, a bug shared by spec and implementation
becomes enshrined as "truth" unless independently cross-checked.

**Definition of done.**
- At least 5 golden personas exist as described, each with a pinned full input set, M1 registry
  vintage, methodology version, and expected output to the cent.
- The original §10 persona is preserved verbatim and tagged "legacy/pre-generalisation" so its
  historical expected values remain a known-answer reference even as the methodology evolves.
- CI reproduces every fixture exactly on every methodology change; a deliberately introduced bug
  in the reference implementation causes at least one fixture to fail.
- At least one fixture's expected output is cross-checked by an independent second implementation
  or a fully-shown hand calculation, not solely generated by the reference implementation itself.
- Any change to a fixture's expected values requires an explicit, reviewed diff to that fixture
  file — never a silent regeneration.

---

### M8 — Standardise accumulation and drawdown to one compounding convention

**Note on tier placement.** M8's raw composite score (high feasibility, low difficulty) would
rank it near the top of the list, but its impact score (2.5, one of the lowest in the batch) and
the fact that it is largely subsumed once M9 lands mean it is placed in P2 rather than P0/P1 —
impact is the primary sort key here, not feasibility/difficulty alone. If M9 is deferred, promote
this to P1 as the cheaper interim fix.

**Problem.** Known imperfection 3: CPF (§4.1/§4.2) and SRS accumulation (§5.1/§5.2) use annual
compounding with contributions credited at year-end, while SRS drawdown (§5.3) and every net-worth
phase (§6–§9) use monthly compounding — different segments of the same person's timeline computed
on structurally different formulas, so a change like switching top-ups to quarterly, or retiring
mid-year, cannot be expressed without redesigning the affected loop.

**Change.** Move CPF and SRS accumulation to monthly compounding using the monthly real rate `r`
already derived in §3, with annual inputs converted to equal monthly amounts credited every month,
matching how the monthly SA contribution is already specified. Every phase then shares one
identical ordinary-annuity monthly formula, eliminating the annual/monthly seam entirely.

**Why it generalises.** Any user whose real contribution pattern isn't "one lump at year-end"
(bonus-timed CPF top-ups, quarterly SRS deposits, a mid-year retirement date) is currently
unrepresentable; a uniform monthly engine handles all of these as ordinary inputs instead of
requiring a new closed-form derivation per case.

| Metric | Score | Why |
| --- | --- | --- |
| Feasibility | 5/5 | Purely an internal convention choice using the monthly real rate already derived in §3; no external data or disputed rule is involved, fully checkable against a regenerated fixture. |
| Difficulty | 2/5 | A formula change in four places (§4.1/4.2/5.1/5.2) using an already-existing rate; the main cost is regenerating and re-verifying the full §10/§11 fixture to the cent. |
| Impact | 2.5/5 | Improves internal consistency and unlocks representing non-annual contribution timing, but most users' answers would not change qualitatively under the old convention. Real CPF interest is calculated monthly but credited annually — not fully monthly-compounded in reality either — so the "closer to reality" framing is only partial. |

**Dependencies.** None.

**Risks.** Every figure in §10 and §11 changes once compounding frequency changes, so the fixture
must be fully regenerated and re-verified to the cent. Largely subsumed if M9 is adopted, since
that naturally uses monthly steps throughout; still valuable as a smaller interim fix if M9 is
deferred.

**Definition of done.**
- §4.1, §4.2, §5.1, §5.2 all use monthly compounding at the monthly real rate `r`, with annual
  input amounts converted to equal monthly credits.
- The full §10/§11 fixture is regenerated under the new convention and the new expected values
  are pinned; old (annual-convention) values are retained as a labelled historical reference.
- A fixture demonstrates a bonus-timed (non-year-end) contribution or a mid-year retirement date
  now producing a distinct, correctly-computed result — impossible to express cleanly under the
  old mixed convention.
- If M9 has already landed when this is picked up, this item is marked "superseded by M9" rather
  than independently implemented — check M9's status first.

---

## P3 — Later / optional

Real value, but either speculative in its current form, dependent on deep P0/P1/P2 groundwork, or
lower priority relative to everything above. Revisit once P0–P2 have landed and stabilised.

### M14 — Add stochastic (Monte Carlo / historical-bootstrap) return modelling and report a success probability

**Problem.** Known imperfection 10: every projection uses one fixed 6% nominal return with zero
variance across a 65+ year horizon. A deterministic model cannot distinguish a market drop in
year 1 of retirement (potentially catastrophic under sequential withdrawal) from the same drop in
year 30 — exactly the sequence-of-returns risk that determines whether a real plan survives.

**Change.** Add a stochastic mode that re-runs the forward-stepping engine (M9) thousands of
times, drawing each period's return from a historical-bootstrap resample or a parametric
distribution (mean/stdev as explicit, cited inputs via M1), and reports the fraction of trials
that don't run out of money before the terminal age — a "success probability" for a given savings
rate/retirement age, or the rate/age needed for a target probability. The deterministic
calculation remains the fast default/expected-value case.

**Why it generalises.** A retirement plan's viability is fundamentally a probability statement
under uncertain returns, not a single point estimate; a probability-of-success output lets every
user pick their own confidence level instead of inheriting someone else's.

| Metric | Score | Why |
| --- | --- | --- |
| Feasibility | 3/5 | The mechanics (bootstrap resampling / Monte Carlo over the existing forward-stepping engine) are standard and checkable, but the return-distribution source and parameters (which market, which asset mix, which historical window, correlation with inflation) are inherently disputable choices reasonable modellers would set differently. |
| Difficulty | 4/5 | A genuine new sub-system: thousands of re-runs of the engine, a resampling/parametric-distribution layer, and substantial validation against the deterministic baseline — comparable to the scale's own example of a "stochastic engine." |
| Impact | 4/5 | Directly addresses Known imperfection 10 and sequence-of-returns risk, central to whether a multi-decade decumulation plan is defensible rather than a single lucky/unlucky path. Not a 5 because the deterministic mode remains usable as a default and this is additive rigor rather than a correctness blocker for every user. |

**Dependencies.** M9 (the stochastic engine re-runs M9's forward simulation, not the backward
closed-form chain).

**Risks.** Materially heavier computationally than the closed-form; results are only as defensible
as the chosen return-distribution's source and parameters, which must be documented and cited, or
the model trades one arbitrary constant for another.

**Definition of done.**
- A stochastic mode exists that runs M9's forward simulation N times (N configurable, thousands by
  default) drawing returns from a documented, cited distribution (historical-bootstrap series or
  parametric mean/stdev), with the distribution's source and parameters recorded via M1.
- Output includes a success probability (fraction of trials not running out of money before
  terminal age) for a given savings rate/retirement age, and the inverse (rate/age needed for a
  target probability).
- The deterministic single-path calculation remains available as the default, fast mode; a test
  confirms the deterministic path's terminal balance falls within the stochastic distribution's
  plausible range for matching inputs.
- A fixture demonstrates the success probability changing meaningfully (and directionally
  correctly — lower for a higher withdrawal rate, higher for a later retirement age) across at
  least two input variations.

---

### M20 — Define a deterministic one-factor-at-a-time sensitivity procedure

**Problem.** The model returns one number ($7,859.22/month under current inputs) with no
indication of which of its roughly fifteen assumptions and decisions it is most sensitive to.
Even short of Monte Carlo (M14), there is no way to see whether the required-savings figure is
dominated by the yield assumption, the safety margin, the BHS-indexation guess, or the
retirement-age choice.

**Change.** For a defined factor set (nominal yield, inflation, BHS annual rise, withdrawal rate,
safety margin, retirement age, hand-entered CPF payout, mortgage figures), perturb each
independently by a defined step (±1pp for rates, ±1 year for ages, ±10% for dollar figures)
holding all others at base, rerun the full solve against each of M19's fixtures, and record ΔPMT
and Δtarget_NW per factor, ranked by `|ΔPMT|` descending. This is a pure computation spec,
independent of how it is later displayed.

**Why it generalises.** Which assumption dominates differs by persona: a near-retiree is far more
sensitive to the withdrawal-rate and CPF-payout assumptions, while a 25-year-old is dominated by
the yield assumption compounding over 40 years. Every user benefits from seeing their own dominant
risk rather than a generic disclaimer.

| Metric | Score | Why |
| --- | --- | --- |
| Feasibility | 5/5 | A pure computation spec over an already-deterministic model: perturb one input at a time by a defined step and re-run the existing solve — no external data, no ambiguity in what the "right" answer is. |
| Difficulty | 2/5 | Requires parameterising the reference implementation's constants so each factor can be perturbed independently and looping the solve per factor per fixture (depends on M19's fixtures existing) — a contained addition of test/analysis code around the existing engine. |
| Impact | 2.5/5 | Valuable diagnostic that helps prioritise which assumption matters most for a given persona, directly serving the "how the model is validated" mandate — but it's a diagnostic overlay that doesn't itself correct any of the model's known wrong or missing pieces. |

**Dependencies.** M19 (the sensitivity procedure reruns the solve against M19's fixture suite, not
a single persona).

**Risks.** One-factor-at-a-time analysis misses interaction effects (e.g. yield and inflation tend
to move together); must be documented as a first-order approximation and stepping stone, not a
substitute for real stochastic modelling (M14).

**Definition of done.**
- A defined factor list (at minimum: nominal yield, inflation, BHS annual rise, withdrawal rate,
  safety margin, retirement age, hand-entered CPF payout, mortgage figures) exists with a
  documented perturbation step size per factor.
- The solve is rerun once per factor per fixture in M19's suite, holding all other factors at
  base, and ΔPMT / Δtarget_NW is recorded per factor.
- Output is ranked by `|ΔPMT|` descending per fixture/persona; a test confirms the ranking differs
  between at least two personas with different ages/horizons (proving the "dominant factor differs
  by persona" claim empirically, not just asserting it).
- Explicitly documented as a first-order, interaction-blind approximation, with a note pointing to
  M14 for full stochastic treatment.

---

### M12 — Distribute the safety margin across phases instead of one 50% lump at retirement

**Problem.** §9.1: a single 50% safety margin is applied exactly once, to `NW_ret`, and nowhere
else. This conflates market-volatility risk during accumulation, sequence-of-returns risk at the
retirement transition, and longevity/expense-blowout risk in the 75+ phase into one undifferentiated
multiplier sized by feel for one person's plan.

**Change.** Replace the single §9.1 multiplier with margins applied where each risk arises: a
smaller buffer on `NW_75` (longevity/expense-inflation risk), a buffer on `NW_65` sized for
sequence-of-returns risk at the point withdrawals begin, and optionally a smaller buffer on the
accumulation-phase contribution. Each margin becomes a separately labelled, separately justified
assumption rather than one undocumented constant.

**Why it generalises.** Every user's plan has the same three risk sources in different proportions
depending on how far they are from retirement and how long their drawdown horizon is; a single
multiplier sized for a 45-year retirement age with a 30-year drawdown does not transfer correctly
to a 60-year retirement age with a 15-year drawdown.

| Metric | Score | Why |
| --- | --- | --- |
| Feasibility | 3/5 | No external rule or data is needed, but there is no objectively correct split of one guessed multiplier into three — splitting one guessed number into three guessed numbers is not obviously more defensible on its own, as the proposal's own risk section concedes. |
| Difficulty | 2/5 | Replacing one constant with three applied at existing formula points (§6, §7/8 boundary, §9.1) is a contained edit with new decision inputs and a fixture re-check, not a new sub-model. |
| Impact | 2/5 | Makes the assumption structure more legible but, absent empirical return-distribution grounding (deferred to M14), does not clearly produce a more correct number than the single 50% multiplier it replaces — closer to a documentation/structure refinement than a correctness fix. |

**Dependencies.** None declared, but treat as most defensible once M14 (or at least M13) exists to
ground the split empirically rather than splitting one guess into three guesses.

**Risks.** Without grounding from actual return-distribution data (M14), splitting one guessed
number into three guessed numbers is not obviously more defensible — treat as an interim step
toward probability-based sizing, not a substitute for it.

**Definition of done.**
- Three separately labelled margin inputs exist (accumulation-phase buffer, NW_65
  sequence-of-returns buffer, NW_75 longevity buffer), each with its own documented rationale —
  no single undocumented 50% constant remains at §9.1.
- A fixture with all three margins collectively equivalent to the original 50%-at-NW_ret produces
  the same `target_NW`/PMT as today's §10 fixture, proving this is a re-labelling/re-distribution,
  not silently a different total margin.
- Each margin's rationale is documented as an explicit, named assumption, cross-referenced to
  M14/M13 if/when those land, rather than left as a bare number.

---

## Non-goals / deliberately deferred

Explicitly out of scope for this roadmap, with the reasoning for excluding each:

- **CPF Investment Scheme (CPFIS).** OA/SA balances actively invested in approved unit trusts/
  shares can earn a materially different return than CPF's statutory base rate. Identified as a
  real gap but not made its own item: M13 explicitly scopes its glidepath to market-asset
  (SRS/liquid) yield only and treats CPF's own rate as fixed (owned by M3). Left as a non-goal
  given the added complexity relative to the minority of members who actively invest CPF savings.
- **Long-term-care / nursing-home tail-risk cost.** A large, lumpy late-life cost distinct from
  steady healthcare-cost inflation. Partially mitigated by M15's healthcare-escalation expense
  category but not modelled as its own stochastic risk. Comparable in scope to M14's Monte Carlo
  work; left for a later pass once M14 itself has landed and proven out.
- **Product/UX/infrastructure content.** No such content was found among the 20 items requiring
  exclusion — every proposal stayed within methodology scope (what is modelled, how, what the
  inputs are, how it's validated). Nothing was dropped purely for being out of scope; this is
  recorded here only to confirm the scope discipline held throughout scoring and synthesis.
- **Per-phase safety margin as several independent sub-proposals.** Considered splitting M12 into
  one item per phase-specific margin; rejected because the three phase-specific margins are one
  coherent piece of work with a single shared rationale (replacing one multiplier with several),
  not independently valuable in isolation. Kept as the single item M12.
- **"Solve for retirement age" as a standalone item, separate from "generalise the solve to any
  target unknown."** Rejected as true duplication — a general exchangeable-unknowns solver
  implements the retirement-age case as one of its targets, not as separate work. Merged into M10.

---

## Sequencing notes

The critical path runs **M1 → M3 → {M4, M5, M16, M15}**, with **M5 → M6, M5 → M7**, and
**M16 → M17** as the next layer: M1's registry and M3's real account model are the two items
almost everything else reads from, so they must land first and stay stable. M9 (forward
simulation) is architecturally independent of M1/M3 and could be built in parallel by a second
workstream — it is scheduled in P0 primarily because M7's affordability assertion and M15's
time-varying mortgage/expense modelling are far more naturally built on a forward engine than
bolted onto the backward closed-form chain, and building them twice (once now, once after M9)
would be wasted work. M2 (nominal/real unit fix) is independent of both chains and should be
fixed before or alongside M1/M3, since layering CPF-lifecycle logic (M3) on top of a known unit
bug just relocates the bug rather than fixing it. Within P1, M5 unlocks the largest amount of
downstream value per unit of effort: it feeds M7 (the single highest-impact item after the CPF
core, at impact 5) and M6, and materially improves M4's payout derivation even without a formal
dependency edge between them. M19's fixture suite is scheduled in P2 by dependency (it only
formally requires M1), but several of its personas cannot get a *correct* expected value until
M3, M5, and M16 exist — treat M19 as a rolling deliverable that grows one persona at a time as
each corresponding P0/P1 item lands, rather than a single block of work done only after P1
finishes. M14 (stochastic modelling) and M17 (household modelling) are the two largest remaining
items by difficulty once P0/P1 land; neither blocks the other, so they can be sequenced in either
order in P2/P3 based on which matters more to the next cohort of users the tool needs to serve.
