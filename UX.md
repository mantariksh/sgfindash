# Financial Planning App — UX Plan

Singapore-focused retirement planning web app. Single-page view/edit, freemium with tab-gated paid tier.

Scope note: this document covers UX and product structure only. Calculation methodology (retirement spending model, property mechanics, CPF projection logic) is handled separately.

---

## Page Layout

Single page, top to bottom.

### 1. Dashboard

**Plan completeness**

A percentage based on how many inputs are real user data vs. seeded defaults.

- Deliberately *not* called "confidence" — in retirement planning that term means probability of plan success, and conflating the two would let a user read "95%" as "my plan is on track" when it may mean "you have thoroughly documented that you will run out of money at 71."
- Paired with a "what's missing" checklist, each item deep-linking to the relevant tab. The checklist is the actionable part; the number alone isn't.
- Items behind locked tabs appear as *unlock to add*, not as penalties.
- Stale inputs do **not** silently reduce the score. Instead, a targeted confirm prompt: "Income last updated Dec 2025 — still $8,500?" One tap resets recency.

**Headline figures**

- Current net worth
- Per-month savings goal
- Years to retirement

**Savings scenario graph**

- Three lines: current savings rate, one band above, one band below.
- Framed as effort, not abstraction: "if you saved 20% more."
- Band width is user-adjustable; ±20% is only the default.
- Each line labelled with its resulting retirement age.

### 2. Sticky Dashboard Strip

When the user scrolls into the input tabs, the dashboard collapses into a persistent strip showing **retirement age**, **monthly savings goal**, and **net worth**. Values animate on change.

This is the core interaction of the product. Editing a number must visibly move the answer without scrolling — the input→output feedback loop is the reason someone uses this instead of reading a static article.

### 3. Input Tabs

Tabs: **Income · Expenses · CPF · SRS · Property · Other assets · Assumptions**

- Each tab header shows a completion indicator, and a lock icon where gated.
- Every field is pre-seeded with a sensible default rather than left empty. Defaults are visually distinguishable from user-entered values.
- **Assumptions tab** exists as its own surface so the model isn't a black box. The target audience builds spreadsheets; they won't trust numbers they can't audit or override.
- CSV / Sheets export available.

**Mobile:** horizontally scrollable tab strip, or accordion sections below ~600px. Seven tabs will not fit across a phone.

---

## User Flows

### 1. Onboarding (everyone)

1. Land directly on three questions — current age, target retirement age, rough bank balance (dropdown, not a number input; signals "rough is fine" and feels less invasive).
2. Small "Log in" in the corner. **No new-vs-existing fork** — self-classification is friction before any value is delivered.
3. Straight to the main page.
4. Dashboard is populated immediately from seeded Singaporean defaults, labelled: *"Estimated from a typical 32-year-old in Singapore. Edit anything to personalise."* Not an empty or apologetic first impression.
5. Free tabs editable right away. Locked tabs visible but gated.
6. Work saves to `localStorage` unauthenticated — survives refresh — with a clear line that it lives on this device only until they create an account.

### 2. Account Creation

1. Free account, no payment. Buys cross-device persistence.
2. On sign-up, local plan migrates to the account.
3. Magic link or standard auth. On failed login, a **neutral message that doesn't reveal whether the email exists** — account enumeration on a finance app is worth avoiding.

### 3. Subscribing

Price point: a Ya Kun kopi per month.

1. Triggered by tapping a locked tab, or from the completeness checklist.
2. Requires an account. If they already have one, no re-auth.
3. On success, redirect back to **the tab they were trying to open** — not the dashboard.
4. Locked tabs unlock; their seeded defaults become editable.

### 4. Returning User

1. "Log in" from the landing screen, or auto-resume if session persists.
2. Main page, with refresh prompts for any input that's gone stale.

---

## Tier Split

The free tier has to produce a plan someone would actually believe, or the paywall never gets a chance to convert.

| Free | Paid |
| --- | --- |
| Income | SRS |
| Expenses | Property |
| CPF | Other assets |
| | Assumptions overrides |
| | Export |

The split runs along "everyone has this" vs. "you have this if your situation is more complex" — which is also roughly where willingness to pay sits.

### Locked tabs still feed the model

Since everything is seeded, a free user's property and SRS figures aren't blank — they're **assumed**. Say so explicitly on the locked tab:

> "We've assumed you own an HDB flat worth $X. Unlock to use your real numbers."

This is a much sharper pitch than a generic upgrade prompt, because it shows precisely which assumption is distorting their answer. It also keeps the completeness meter honest rather than turning it into a nag.

---

## Open Items

- **Retention.** Monthly billing needs a reason for someone to still be there in month six. Annual CPF parameter changes are that reason if surfaced well — "FRS updated for 2027, your plan has been recalculated" is a retention event.
- **Cancellation behaviour.** Decide early. Read-only access to their plan is friendlier than deletion, and makes resubscribing easy.
- **Regulatory.** Worth checking where MAS draws the line between a calculator and financial advice — "your savings goal is $X/month" is a recommendation. Needs a real answer, not a guess.
- **Uncertainty modelling.** Three deterministic lines imply more precision than the model has. The dominant uncertainties in SG retirement outcomes are investment return, inflation, and property — not savings discipline. Not a v1 blocker, but worth a plan for showing return variance later.