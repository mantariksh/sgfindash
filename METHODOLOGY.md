# Retirement Planning Methodology

This document describes the calculation methodology used by the source spreadsheet
("Retirement planning (Antariksh)"), in enough detail to reproduce every number in it
exactly. It is a Singapore-specific model (CPF, SRS).

It describes the methodology **as it currently is**, including its known
inconsistencies and simplifications. Those are called out in
[Known imperfections](#known-imperfections) — they are documented, not fixed.

---

## 1. Overview

The model works **backwards** from the end of life to today. It answers one question:

> *How much do I need to save per month, starting now, to retire at my target age?*

The timeline is split into four phases, separated by three ages:

```
  today ──────► retirement ──────► 65 ──────► 75 ──────► ∞
   (30)           (45)          (SRS start)  (SRS end)

  [ accumulate ]  [ drawdown  ]  [ drawdown ]  [ perpetuity ]
                   no CPF/SRS     CPF + SRS      CPF only
```

Solve order (each step consumes the result of the one after it):

1. **CPF** — project SA+MA to age 65, derive the RA balance, look up the CPF LIFE monthly payout.
2. **SRS** — project the SRS balance to age 65, amortise it to zero over the following 10 years.
3. **Age 75+** — apply a fixed safe withdrawal rate to residual expenses ⇒ *net worth needed at 75*.
4. **Age 65→75** — discount back through 10 years of net drawdown ⇒ *net worth needed at 65*.
5. **Retirement→65** — discount back through 20 years of full drawdown ⇒ *net worth needed at retirement*.
6. **Apply safety margin**, then solve for the monthly savings required from today.

Everything from step 2 onwards is in **real (today's) dollars**. Nothing is inflated.

---

## 2. Inputs

### 2.1 Assumptions

| Name | Value |
| --- | --- |
| Annual inflation rate | `0.02` |
| Annual investment yield (nominal) | `0.06` |
| Annual rise in BHS | `$5,000.00` |

### 2.2 Facts

| Name | Value |
| --- | --- |
| Current age | `30` |
| CPF SA and MA annual interest rate | `0.04` |
| Current liquid assets | `$866,000.00` |
| Current SRS balance | `$54,100.00` |
| Current SA balance | `$46,559.88` |
| Current MA balance | `$75,491.95` |
| Monthly compulsory SA contribution | `$1,035.77` |
| Monthly compulsory MA contribution | `$0.00` (assume MA already maxed out) |
| Current BHS | `$75,500.00` |

### 2.3 Decisions

| Name | Value |
| --- | --- |
| Retirement age | `45` |
| Annual withdrawal rate from 75 onwards | `0.0325` |
| Monthly mortgage, retirement → 65 | `$5,000.00` |
| Monthly mortgage, 65 → 75 | `$5,000.00` |
| Monthly mortgage, 75 onwards | `$0.00` |
| Monthly expenses excluding insurance | `$5,000.00` |
| Monthly insurance payments | `$1,000.00` |
| Annual SRS top up | `$15,300.00` |
| Annual CPF top up | `$8,000.00` |
| Age of first SRS withdrawal | `65` |
| Safety margin | `0.50` |

### 2.4 Manually looked-up input

| Name | Value |
| --- | --- |
| Monthly CPF payout after 65 (today's prices) | `$2,100.00` |

This is **not derived by the model**. It is read off the CPF LIFE payout estimator by hand.
The spreadsheet's own note: *"Need to go to this link and check that the required CPF savings
for this payout is less than the RA balance at 65 in the CPF sheet."* So the CPF projection
(§4) exists only as a **sanity check** on this hand-entered number, not as its source.

---

## 3. Derived rates

Two rates are derived once and used everywhere.

**Annual real yield** — Fisher equation, exact form (not the `nominal − inflation` approximation):

```
r_annual_real = (1 + nominal) / (1 + inflation) − 1
              = 1.06 / 1.02 − 1
              = 0.03921568627450989   (as an IEEE-754 double; exact value is 2/51)
```

**Monthly real yield** — geometric, i.e. the rate that compounds to `r_annual_real` over 12 months:

```
r_monthly_real = (1 + r_annual_real)^(1/12) − 1
               = 0.0032106665865219153...
```

> ⚠️ The spreadsheet *displays* this as `0.0032`. That is display rounding only.
> **Use the full-precision value.** Using a literal `0.0032` breaks every downstream figure
> (e.g. the age-31 / $5,000 table cell becomes `$960,913` instead of `$961,032`).

Notation used below: `r = r_monthly_real`, `R = r_annual_real`.

---

## 4. CPF projection

**Assumptions stated in the sheet:**
- Nothing in OA.
- MA is always maxed out at the BHS, so MA contributions *and* MA interest overflow into SA.
  Because SA and MA earn the same 4%, the **SA+MA total** can be grown as a single pot.
- No contributions after retirement.

### 4.1 Accumulation, current age → retirement age

Start with the combined balance:

```
B_0 = SA_0 + MA_0 = 46,559.88 + 75,491.95 = 122,051.83
```

Then for each of the `45 − 30 = 15` years, **annual compounding with contributions
credited at the end of the year (ordinary annuity — contributions earn no interest in the
year they are made):**

```
B_{k+1} = B_k × (1 + 0.04) + (12 × monthly_SA_contribution) + annual_CPF_topup
        = B_k × 1.04 + 12 × 1,035.77 + 8,000
        = B_k × 1.04 + 20,429.24
```

⇒ **SA + MA balance at retirement (45) = `$628,875.13`**

### 4.2 Growth, retirement age → 65

No further contributions; pure annual compounding for `65 − 45 = 20` years:

```
B_65 = 628,875.13 × 1.04^20
```

⇒ **SA + MA balance at 65 = `$1,377,942.85`**

### 4.3 BHS and the RA balance at 65

BHS grows **linearly**, not geometrically:

```
BHS_65 = BHS_now + annual_BHS_rise × (65 − current_age)
       = 75,500 + 5,000 × 35
       = 250,500
```

MA is assumed to sit exactly at the BHS at age 65, so everything else is SA, which
transfers to RA:

```
RA_65 = B_65 − BHS_65 = 1,377,942.85 − 250,500 = 1,127,442.85
```

⇒ **RA balance at 65 = `$1,127,442.85`**, used only to sanity-check the `$2,100` payout.

---

## 5. SRS projection

**Assumption stated in the sheet:** monthly withdrawals, with the goal of reaching a zero
balance within 10 years.

### 5.1 Accumulation, current age → retirement age

Annual compounding at the **real** yield `R`, top-ups at end of year (ordinary annuity),
for `45 − 30 = 15` years:

```
S_{k+1} = S_k × (1 + R) + annual_SRS_topup
S_0     = 54,100
```

⇒ **SRS balance at retirement (45) = `$400,916.22`**

### 5.2 Growth, retirement age → first withdrawal

No further top-ups, `65 − 45 = 20` years of annual compounding at `R`:

```
S_65 = 400,916.22 × (1 + R)^20
```

⇒ **SRS balance at 65 = `$865,301.58`**

### 5.3 Withdrawal

Amortise `S_65` to exactly zero over `10 × 12 = 120` months. **Monthly** compounding at `r`,
ordinary annuity (withdrawal at end of month):

```
PMT = S_65 × r / (1 − (1 + r)^(−120))
```

⇒ **Monthly SRS withdrawal = `$8,700.35`**

Note the deliberate mixed compounding: accumulation is annual, withdrawal is monthly. The
sheet labels this explicitly ("Assume annual compounding" / "Assume monthly compounding
(makes calculation easier)").

---

## 6. Phase: age 75 onwards ("SRS+10 onwards")

After the SRS is exhausted, the plan is a **perpetuity**: never touch principal, live off a
fixed safe withdrawal rate forever.

```
monthly_expenses_75 = mortgage_75 + living_expenses + insurance − CPF_payout
                    = 0 + 5,000 + 1,000 − 2,100
                    = 3,900

NW_75 = monthly_expenses_75 × 12 / annual_withdrawal_rate
      = 3,900 × 12 / 0.0325
      = 46,800 / 0.0325
```

⇒ **Liquid net worth needed at 75 = `$1,440,000.00`**

---

## 7. Phase: age 65 → 75 ("SRS withdrawal years")

Gross spending, funded by CPF LIFE + SRS + a top-up from investments:

```
total_monthly_expenses = mortgage_65_75 + living_expenses + insurance
                       = 5,000 + 5,000 + 1,000 = 11,000

monthly_investment_draw = 11,000 − CPF_payout − SRS_withdrawal
                        = 11,000 − 2,100 − 8,700.3504...
                        = 199.6496...   (displayed as $199.65)
```

Now find the balance at 65 that, after 120 months of growth at `r` and monthly withdrawals
of `monthly_investment_draw`, lands exactly on `NW_75`. Present value of a target plus an
ordinary annuity:

```
NW_65 = NW_75 / (1 + r)^120  +  monthly_investment_draw × (1 − (1 + r)^(−120)) / r
```

⇒ **Liquid net worth needed at 65 = `$1,000,035.71`**

> Use the unrounded `199.6496...`, not `199.65`. (The rounded value gives `$1,000,035.75` —
> harmless here, but it drifts in later steps.)

---

## 8. Phase: retirement → 65 ("Retirement to SRS withdrawal")

No CPF and no SRS income in this window — everything comes out of investments.

```
total_monthly_expenses = mortgage_ret_65 + living_expenses + insurance
                       = 5,000 + 5,000 + 1,000 = 11,000
```

Number of months: `(65 − 45) × 12 = 240`. Same present-value form:

```
NW_ret = NW_65 / (1 + r)^240  +  11,000 × (1 − (1 + r)^(−240)) / r
```

⇒ **Amount of savings needed at retirement = `$2,302,031.91`**

---

## 9. Phase: today → retirement ("Now to retirement")

### 9.1 Apply the safety margin

```
target_NW = NW_ret × (1 + safety_margin)
          = 2,302,031.91 × 1.5
```

⇒ **Net worth needed for retirement = `$3,453,047.86`**

The margin is applied **once, only here** — not to `NW_75`, `NW_65`, or `NW_ret`.

### 9.2 Solve for required monthly savings

`N = (45 − 30) × 12 = 180` months. Current liquid assets grow at `r`; savings are contributed
at the **end** of each month (ordinary annuity) and grow at `r`:

```
FV(N) = liquid_assets_now × (1 + r)^N  +  PMT × ((1 + r)^N − 1) / r
```

Set `FV(180) = target_NW` and solve for `PMT`:

```
PMT = (target_NW − liquid_assets_now × (1 + r)^180) × r / ((1 + r)^180 − 1)
    = (3,453,047.86 − 1,542,067.18) × r / ((1 + r)^180 − 1)
```

⇒ **Exact savings needed per month = `$7,859.22`**

### 9.3 Savings-rate projection table

A grid of "what will my net worth be at age `A` if I save `S` per month". Same accumulation
formula, `n = (A − 30) × 12` months, **rounded to the nearest dollar**:

```
cell(A, S) = 866,000 × (1 + r)^n  +  S × ((1 + r)^n − 1) / r
```

Rows run age 31→55, columns are `S ∈ {0, 5,000, 7,500, 10,000, 11,000, 12,000, 15,000}`.
The table extends past the retirement age (to 55) purely as a "what if I keep going" view;
it feeds nothing else.

---

## 10. Worked example (full reproduction)

Using **exactly** the inputs in §2, every value below must be reproduced to the cent.
This is the regression fixture.

### 10.1 Derived rates

| Quantity | Expected |
| --- | --- |
| `r_annual_real` | `0.03921568627450989` (IEEE-754 double) |
| `r_monthly_real` | `0.0032106665865219153` |

### 10.2 CPF

| Quantity | Expected |
| --- | --- |
| SA + MA at retirement (45) | `$628,875.13` |
| SA + MA at 65 | `$1,377,942.85` |
| Estimated BHS at 65 | `$250,500.00` |
| RA balance at 65 | `$1,127,442.85` |
| Monthly CPF payout (today's prices) | `$2,100.00` *(hand-entered)* |

Intermediate SA+MA balances (end of each year), useful for pinpointing an off-by-one in the
accumulation loop of §4.1. These are **not** in the source sheet — they are produced by the
reference implementation in §11, which reproduces the sheet's age-45 figure exactly:

| Age | SA + MA | Age | SA + MA |
| --- | --- | --- | --- |
| 30 (start) | `$122,051.83` | 38 | `$355,276.00` |
| 31 | `$147,363.14` | 39 | `$389,916.28` |
| 32 | `$173,686.91` | 40 | `$425,942.17` |
| 33 | `$201,063.63` | 41 | `$463,409.09` |
| 34 | `$229,535.41` | 42 | `$502,374.70` |
| 35 | `$259,146.07` | 43 | `$542,898.93` |
| 36 | `$289,941.15` | 44 | `$585,044.12` |
| 37 | `$321,968.04` | 45 | `$628,875.13` |

### 10.3 SRS

| Quantity | Expected |
| --- | --- |
| SRS balance at retirement (45) | `$400,916.22` |
| SRS balance at 65 | `$865,301.58` |
| Monthly SRS withdrawal (65→75) | `$8,700.35` |

### 10.4 Backward solve

| Quantity | Expected |
| --- | --- |
| Total monthly expenses, 75+ (net of CPF) | `$3,900.00` |
| Liquid net worth needed at 75 | `$1,440,000.00` |
| Total monthly expenses, 65→75 (gross) | `$11,000.00` |
| Monthly withdrawal from investments, 65→75 | `$199.65` (unrounded `199.6496…`) |
| Liquid net worth needed at 65 | `$1,000,035.71` |
| Total monthly expenses, retirement→65 | `$11,000.00` |
| Savings needed at retirement | `$2,302,031.91` |
| Net worth needed for retirement (×1.5) | `$3,453,047.86` |
| **Exact savings needed per month** | **`$7,859.22`** |

### 10.5 Savings-rate table (spot checks)

| Age | Savings/mo | Expected |
| --- | --- | --- |
| 31 | `$0` | `$899,961` |
| 31 | `$5,000` | `$961,032` |
| 40 | `$10,000` | `$2,733,383` |
| 45 | `$0` | `$1,542,067` |
| 52 | `$12,000` | `$6,992,893` |
| 55 | `$15,000` | `$9,815,443` |

### 10.6 Full savings-rate table

Rounded to the nearest dollar.

| Age | $0 | $5,000 | $7,500 | $10,000 | $11,000 | $12,000 | $15,000 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 31 | 899,961 | 961,032 | 991,567 | 1,022,103 | 1,034,317 | 1,046,531 | 1,083,174 |
| 32 | 935,253 | 1,059,790 | 1,122,059 | 1,184,327 | 1,209,234 | 1,234,142 | 1,308,864 |
| 33 | 971,930 | 1,162,422 | 1,257,667 | 1,352,913 | 1,391,011 | 1,429,110 | 1,543,405 |
| 34 | 1,010,045 | 1,269,078 | 1,398,594 | 1,528,110 | 1,579,917 | 1,631,723 | 1,787,143 |
| 35 | 1,049,654 | 1,379,916 | 1,545,047 | 1,710,178 | 1,776,231 | 1,842,283 | 2,040,440 |
| 36 | 1,090,817 | 1,495,102 | 1,697,244 | 1,899,386 | 1,980,243 | 2,061,100 | 2,303,670 |
| 37 | 1,133,595 | 1,614,804 | 1,855,409 | 2,096,013 | 2,192,255 | 2,288,497 | 2,577,223 |
| 38 | 1,178,049 | 1,739,201 | 2,019,776 | 2,300,352 | 2,412,582 | 2,524,812 | 2,861,503 |
| 39 | 1,224,247 | 1,868,475 | 2,190,590 | 2,512,704 | 2,641,549 | 2,770,395 | 3,156,932 |
| 40 | 1,272,257 | 2,002,820 | 2,368,101 | 2,733,383 | 2,879,496 | 3,025,608 | 3,463,946 |
| 41 | 1,322,149 | 2,142,433 | 2,552,575 | 2,962,716 | 3,126,773 | 3,290,830 | 3,783,000 |
| 42 | 1,373,998 | 2,287,521 | 2,744,282 | 3,201,043 | 3,383,748 | 3,566,452 | 4,114,566 |
| 43 | 1,427,881 | 2,438,298 | 2,943,507 | 3,448,716 | 3,650,800 | 3,852,883 | 4,459,134 |
| 44 | 1,483,876 | 2,594,989 | 3,150,545 | 3,706,102 | 3,928,324 | 4,150,547 | 4,817,215 |
| 45 | 1,542,067 | 2,757,824 | 3,365,703 | 3,973,581 | 4,216,732 | 4,459,884 | 5,189,338 |
| 46 | 1,602,540 | 2,927,045 | 3,589,297 | 4,251,550 | 4,516,451 | 4,781,352 | 5,576,054 |
| 47 | 1,665,385 | 3,102,902 | 3,821,661 | 4,540,419 | 4,827,922 | 5,115,426 | 5,977,936 |
| 48 | 1,730,694 | 3,285,655 | 4,063,136 | 4,840,617 | 5,151,609 | 5,462,601 | 6,395,578 |
| 49 | 1,798,565 | 3,475,576 | 4,314,081 | 5,152,586 | 5,487,989 | 5,823,391 | 6,829,597 |
| 50 | 1,869,097 | 3,672,944 | 4,574,867 | 5,476,791 | 5,837,560 | 6,198,329 | 7,280,638 |
| 51 | 1,942,395 | 3,878,052 | 4,845,880 | 5,813,709 | 6,200,840 | 6,587,971 | 7,749,366 |
| 52 | 2,018,567 | 4,091,203 | 5,127,521 | 6,163,839 | 6,578,366 | 6,992,893 | 8,236,475 |
| 53 | 2,097,726 | 4,312,713 | 5,420,207 | 6,527,700 | 6,970,697 | 7,413,695 | 8,742,687 |
| 54 | 2,179,990 | 4,542,910 | 5,724,370 | 6,905,830 | 7,378,414 | 7,850,998 | 9,268,750 |
| 55 | 2,265,480 | 4,782,134 | 6,040,462 | 7,298,789 | 7,802,120 | 8,305,451 | 9,815,443 |

---

## 11. Reference implementation

Verified to reproduce every figure in §10 exactly.

```python
INFLATION       = 0.02
NOMINAL_YIELD   = 0.06
BHS_ANNUAL_RISE = 5_000.0

CURRENT_AGE      = 30
CPF_RATE         = 0.04
LIQUID_ASSETS    = 866_000.0
SRS_BALANCE      = 54_100.0
SA_BALANCE       = 46_559.88
MA_BALANCE       = 75_491.95
SA_MONTHLY       = 1_035.77
BHS_NOW          = 75_500.0

RETIREMENT_AGE   = 45
WITHDRAWAL_RATE  = 0.0325
MORTGAGE_RET_65  = 5_000.0
MORTGAGE_65_75   = 5_000.0
MORTGAGE_75_PLUS = 0.0
LIVING_EXPENSES  = 5_000.0
INSURANCE        = 1_000.0
SRS_TOPUP        = 15_300.0
CPF_TOPUP        = 8_000.0
SRS_START_AGE    = 65
SAFETY_MARGIN    = 0.50

CPF_PAYOUT       = 2_100.0   # hand-entered from the CPF LIFE estimator

# --- rates ---
R = (1 + NOMINAL_YIELD) / (1 + INFLATION) - 1      # annual real
r = (1 + R) ** (1 / 12) - 1                        # monthly real

# --- CPF: annual compounding, contributions at end of year ---
cpf = SA_BALANCE + MA_BALANCE
for _ in range(RETIREMENT_AGE - CURRENT_AGE):
    cpf = cpf * (1 + CPF_RATE) + SA_MONTHLY * 12 + CPF_TOPUP
cpf_at_retirement = cpf                                            # 628,875.13
cpf_at_65 = cpf * (1 + CPF_RATE) ** (SRS_START_AGE - RETIREMENT_AGE)  # 1,377,942.85
bhs_at_65 = BHS_NOW + BHS_ANNUAL_RISE * (SRS_START_AGE - CURRENT_AGE) #   250,500
ra_at_65 = cpf_at_65 - bhs_at_65                                   # 1,127,442.85

# --- SRS: annual compounding in, monthly amortisation out ---
srs = SRS_BALANCE
for _ in range(RETIREMENT_AGE - CURRENT_AGE):
    srs = srs * (1 + R) + SRS_TOPUP
srs_at_retirement = srs                                            #   400,916.22
srs_at_65 = srs * (1 + R) ** (SRS_START_AGE - RETIREMENT_AGE)      #   865,301.58
srs_monthly = srs_at_65 * r / (1 - (1 + r) ** -120)                #     8,700.35

# --- 75+: perpetuity at the safe withdrawal rate ---
expenses_75 = MORTGAGE_75_PLUS + LIVING_EXPENSES + INSURANCE - CPF_PAYOUT   # 3,900
nw_75 = expenses_75 * 12 / WITHDRAWAL_RATE                         # 1,440,000.00

# --- 65 -> 75 ---
expenses_65_75 = MORTGAGE_65_75 + LIVING_EXPENSES + INSURANCE      #    11,000
draw_65_75 = expenses_65_75 - CPF_PAYOUT - srs_monthly             #       199.65
nw_65 = nw_75 / (1 + r) ** 120 + draw_65_75 * (1 - (1 + r) ** -120) / r
                                                                   # 1,000,035.71
# --- retirement -> 65 ---
expenses_ret_65 = MORTGAGE_RET_65 + LIVING_EXPENSES + INSURANCE    #    11,000
months = (SRS_START_AGE - RETIREMENT_AGE) * 12                     #       240
nw_retirement = (nw_65 / (1 + r) ** months
                 + expenses_ret_65 * (1 - (1 + r) ** -months) / r) # 2,302,031.91

# --- today -> retirement ---
target = nw_retirement * (1 + SAFETY_MARGIN)                       # 3,453,047.86
n = (RETIREMENT_AGE - CURRENT_AGE) * 12                            #       180
grown = LIQUID_ASSETS * (1 + r) ** n                               # 1,542,067.18
monthly_savings = (target - grown) * r / ((1 + r) ** n - 1)        #     7,859.22

def projected_net_worth(age, monthly_savings):
    """Savings-rate table cell; round to nearest dollar for display."""
    n = (age - CURRENT_AGE) * 12
    return LIQUID_ASSETS * (1 + r) ** n + monthly_savings * ((1 + r) ** n - 1) / r
```

---

## Known imperfections

Documented as-is. Do not silently "fix" these when porting — reproducing the sheet exactly
is the requirement; changes should be explicit and opt-in.

1. **CPF is projected nominally but the payout is quoted in real terms.** SA/MA grow at a
   nominal 4% with no inflation adjustment, giving a nominal `$1,127,442.85` RA balance at
   65 — but the `$2,100` payout is described as "in today's prices" and is used unadjusted
   against real-dollar expenses for 65→∞. The RA balance and the payout are therefore in
   different units, and the sanity check ("required CPF savings < RA balance") compares a
   nominal balance to a real-dollar requirement.

2. **The CPF payout is hand-entered, not derived.** Changing any CPF input does not change
   the payout. The CPF sheet is a check, not a source. Any app must either keep this as a
   user input or add a real CPF LIFE payout model.

3. **Inconsistent compounding conventions.** CPF and SRS *accumulation* use annual
   compounding with contributions credited at year-end (so a year's contributions earn zero
   interest that year — an understatement vs. real CPF, which credits interest monthly).
   All *drawdown* and the personal-savings accumulation use monthly compounding. The sheet
   acknowledges this ("makes calculation easier").

4. **Real CPF interest rules are not modelled.** No extra interest on the first $60k / $30k,
   no OA, no OA→SA transfers, no contribution ceilings, no age-based allocation changes, no
   FRS/ERS cap on the RA (the model assumes the entire `$1.13M` SA balance can back a CPF
   LIFE payout, which is far above the actual Enhanced Retirement Sum).

5. **BHS grows linearly at a flat $5,000/yr**, and MA is assumed to sit exactly at the BHS
   at 65 with all overflow in SA.

6. **SRS tax is ignored.** In Singapore 50% of SRS withdrawals are taxable; the model treats
   the `$8,700.35/mo` withdrawal as fully spendable. The 10-year withdrawal window and the
   penalty-free withdrawal age are also treated as fixed rather than rule-derived.

7. **No income, tax, or CPF contribution modelling before retirement.** The monthly savings
   figure is a plug — the model never checks it is achievable given income, nor that the
   `$1,035.77` SA contribution and the `$15,300` / `$8,000` top-ups remain affordable.

8. **Expenses are flat in real terms forever** within each phase — no healthcare ramp in old
   age, no lumpy costs, no mortgage amortisation schedule (the mortgage is a flat $5,000/mo
   that vanishes at exactly 75).

9. **The 75+ phase is a perpetuity, not a horizon.** It assumes principal is never touched
   and the 3.25% withdrawal rate holds forever; there is no terminal age and no bequest
   target.

10. **Deterministic, single-path.** One fixed 6% nominal return, no volatility, no sequence-
    of-returns risk, no Monte Carlo. The 50% safety margin is the only cushion, and it is
    applied at a single point (the retirement target) rather than to each phase.

11. **Label inconsistency in the source.** The CPF and SRS sheets both label a cell
    "Age of first SRS *contribution*" with value 65; it is actually the age of first SRS
    *withdrawal*. Contributions run from the current age to retirement.

12. **Mortgage is duplicated across phases** as three separate inputs
    (`retirement→65`, `65→75`, `75+`) with no consistency check between them.
