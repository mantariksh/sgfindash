import { z } from 'zod';

/**
 * The single collection holding everything we know about a user: their
 * identity, their METHODOLOGY.md inputs, and the last projection we solved for
 * them. One document per user, keyed by Clerk user ID.
 *
 * Numeric policy: every monetary amount and rate is stored as a BSON double
 * (a plain JS `number`). This is deliberate, not laziness — METHODOLOGY.md §3
 * and §10.1 pin the expected figures to IEEE-754 binary64 results (e.g.
 * `r_annual_real = 0.03921568627450989`), so storing them as Decimal128 and
 * round-tripping through decimal would stop the fixture reproducing to the
 * cent. Rounding is a display concern only (§9.3).
 */

export const PLANS_COLLECTION = 'plans';

/** Bump when a migration changes the shape of a stored document. */
export const PLAN_SCHEMA_VERSION = 2;

const money = z.number().finite();
const rate = z.number().finite();
const age = z.number().int().min(0).max(120);

// --- METHODOLOGY.md §2.1 Assumptions -----------------------------------------
// Market/environment numbers the user does not control and would change to run
// a different scenario.

export const AssumptionsSchema = z.object({
	/** §2.1 Annual inflation rate, e.g. 0.02 */
	annualInflationRate: rate,
	/** §2.1 Annual investment yield, nominal, e.g. 0.06 */
	annualNominalYield: rate,
	/** §2.1 Annual rise in the Basic Healthcare Sum, in dollars, e.g. 5000 */
	annualBhsRise: money,
});

// --- METHODOLOGY.md §2.2 Facts -----------------------------------------------
// Things that are true of the user today and are, in principle, lookup-able
// from a CPF/bank statement rather than chosen.

export const FactsSchema = z.object({
	/** §2.2 Current age in whole years. */
	currentAge: age,
	/** §2.2 CPF SA and MA annual interest rate, e.g. 0.04 */
	cpfSaMaAnnualInterestRate: rate,
	/** §2.2 Current liquid (investable) assets. */
	currentLiquidAssets: money,
	/** §2.2 Current SRS balance. */
	currentSrsBalance: money,
	/** §2.2 Current CPF Special Account balance. */
	currentSaBalance: money,
	/** §2.2 Current CPF MediSave Account balance. */
	currentMaBalance: money,
	/** §2.2 Monthly compulsory SA contribution. */
	monthlySaContribution: money,
	/** §2.2 Monthly compulsory MA contribution (0 when MA is already maxed). */
	monthlyMaContribution: money,
	/** §2.2 Current Basic Healthcare Sum. */
	currentBhs: money,
	/**
	 * What the user actually saves per month today. Not part of METHODOLOGY.md's
	 * input set (the model *solves* for savings) — it anchors the dashboard's
	 * savings scenario graph (UX.md), which compares this rate against a band
	 * above and below it.
	 */
	currentMonthlySavings: money,
});

// --- METHODOLOGY.md §2.3 Decisions -------------------------------------------
// Levers the user pulls. These are the inputs a "what if" UI mutates.

export const DecisionsSchema = z.object({
	/** §2.3 Target retirement age. */
	retirementAge: age,
	/** §2.3 Safe annual withdrawal rate applied from 75 onwards, e.g. 0.0325 */
	annualWithdrawalRateFrom75: rate,
	/** §2.3 Monthly mortgage payment, retirement → 65. */
	monthlyMortgageRetirementTo65: money,
	/** §2.3 Monthly mortgage payment, 65 → 75. */
	monthlyMortgage65To75: money,
	/** §2.3 Monthly mortgage payment, 75 onwards. */
	monthlyMortgageFrom75: money,
	/** §2.3 Monthly living expenses, excluding insurance. */
	monthlyExpensesExcludingInsurance: money,
	/** §2.3 Monthly insurance premiums. */
	monthlyInsurance: money,
	/** §2.3 Annual SRS top up. */
	annualSrsTopUp: money,
	/** §2.3 Annual CPF top up. */
	annualCpfTopUp: money,
	/**
	 * §2.3 Age of first SRS *withdrawal*. Known imperfection 11: the source
	 * spreadsheet mislabels this as "age of first SRS contribution".
	 */
	srsFirstWithdrawalAge: age,
	/** §2.3 Safety margin applied once to the retirement target, e.g. 0.5 */
	safetyMargin: rate,
});

// --- METHODOLOGY.md §2.4 Manually looked-up input ----------------------------

export const LookupsSchema = z.object({
	/**
	 * §2.4 Monthly CPF LIFE payout from 65 in today's prices. Known imperfection
	 * 2: this is *not* derived by the model — it is read off the CPF LIFE payout
	 * estimator by hand, so it carries its own provenance.
	 */
	monthlyCpfPayoutFrom65: money,
	/** Where the figure came from, e.g. the CPF LIFE estimator URL. */
	source: z.string().optional(),
	/** When the user last re-checked the estimator. */
	retrievedAt: z.date().optional(),
});

// --- §9.3 savings-rate projection table --------------------------------------
// Presentation config for the "what will my net worth be at age A if I save S
// per month" grid. Feeds nothing else in the model.

export const ProjectionTableConfigSchema = z.object({
	/** First row age, inclusive. §9.3 uses 31. */
	fromAge: age,
	/** Last row age, inclusive. §9.3 uses 55. */
	toAge: age,
	/** Column headers: monthly savings amounts. */
	monthlySavingsColumns: z.array(money),
});

// --- Savings scenario graph config (UX.md) -----------------------------------

export const ScenarioConfigSchema = z.object({
	/**
	 * Width of the band around the current savings rate, e.g. 0.2 plots
	 * "if you saved 20% more / less". User-adjustable; ±20% is only the default.
	 */
	bandPercent: rate,
});

export const PlanInputsSchema = z.object({
	assumptions: AssumptionsSchema,
	facts: FactsSchema,
	decisions: DecisionsSchema,
	lookups: LookupsSchema,
	projectionTable: ProjectionTableConfigSchema,
	scenario: ScenarioConfigSchema,
});

/**
 * A partial update of the inputs — a form typically saves one section, or one
 * field, at a time. Deliberately shallow-per-section so it maps cleanly onto
 * dotted `$set` paths and never has to read-modify-write a whole document.
 */
export const PlanInputsPatchSchema = z.object({
	assumptions: AssumptionsSchema.partial().optional(),
	facts: FactsSchema.partial().optional(),
	decisions: DecisionsSchema.partial().optional(),
	lookups: LookupsSchema.partial().optional(),
	projectionTable: ProjectionTableConfigSchema.partial().optional(),
	scenario: ScenarioConfigSchema.partial().optional(),
});

/**
 * When each input field was last set by the user (as opposed to seeded),
 * keyed `section → field → date`. Drives the plan-completeness meter — a field
 * with no entry here is still a seeded default — and the "still $8,500?"
 * staleness prompts (UX.md). Mirrors the two-level shape of `PlanInputs` so a
 * Mongo `$set` on `touched.facts.currentAge` lands on a real path.
 */
export const TouchedFieldsSchema = z.record(
	z.string(),
	z.record(z.string(), z.date()),
);

// --- Solved output ------------------------------------------------------------
// Cached results of running the model over `inputs`. Everything here is
// derivable, so it can be dropped and recomputed at any time; it is stored so
// the dashboard can render without re-solving, and so we can show what changed
// between saves.

export const PlanResultsSchema = z.object({
	computedAt: z.date(),
	/** Identifies the calculation code that produced these numbers. */
	engineVersion: z.string(),
	/**
	 * Fingerprint of the `inputs` these results were solved from. If it does not
	 * match the current inputs, the results are stale.
	 */
	inputsFingerprint: z.string(),

	/** §3 Derived rates. */
	rates: z.object({
		annualRealYield: rate,
		monthlyRealYield: rate,
	}),

	/** §4 CPF projection. */
	cpf: z.object({
		balanceAtRetirement: money,
		balanceAt65: money,
		bhsAt65: money,
		raBalanceAt65: money,
		/** §10.2 end-of-year SA+MA balances, for pinpointing off-by-ones. */
		annualBalances: z.array(z.object({ age, balance: money })),
	}),

	/** §5 SRS projection. */
	srs: z.object({
		balanceAtRetirement: money,
		balanceAt65: money,
		monthlyWithdrawal: money,
	}),

	/** §6–§8, the backward solve, one entry per phase. */
	phases: z.object({
		/** §6 Perpetuity from 75 onwards. */
		from75: z.object({
			monthlyExpensesNetOfCpfPayout: money,
			netWorthNeeded: money,
		}),
		/** §7 SRS withdrawal years. */
		from65To75: z.object({
			totalMonthlyExpenses: money,
			monthlyInvestmentDraw: money,
			netWorthNeeded: money,
		}),
		/** §8 Retirement → 65, funded entirely from investments. */
		retirementTo65: z.object({
			totalMonthlyExpenses: money,
			netWorthNeeded: money,
		}),
	}),

	/** §9 Today → retirement. */
	solve: z.object({
		/** §9.1 Retirement target after the safety margin. */
		targetNetWorth: money,
		/** §9.2 Today's liquid assets compounded to retirement. */
		projectedLiquidAssetsAtRetirement: money,
		/** §9.2 The answer: exact savings needed per month. */
		monthlySavingsRequired: money,
	}),

	/** §9.3 The savings-rate grid, unrounded. */
	projectionTable: z.object({
		monthlySavingsColumns: z.array(money),
		rows: z.array(z.object({ age, netWorth: z.array(money) })),
	}),
});

// --- The document -------------------------------------------------------------

export const PlanDocumentSchema = z.object({
	/**
	 * Clerk user ID (e.g. `user_2abc…`). Using it as `_id` gives us a free
	 * unique index and makes "one plan per user" a structural guarantee rather
	 * than something the application has to enforce.
	 */
	_id: z.string().min(1),
	schemaVersion: z.number().int().positive(),
	/** Always stored lowercased — see `normaliseEmail`. Uniquely indexed. */
	email: z.string().email(),
	/** Incremented on every write; usable for optimistic concurrency. */
	revision: z.number().int().nonnegative(),
	createdAt: z.date(),
	updatedAt: z.date(),
	inputs: PlanInputsSchema,
	/** Per-field user-edit timestamps; empty for a freshly seeded plan. */
	touched: TouchedFieldsSchema,
	/**
	 * Paid-tier flag. The MVP has no payment integration — "subscribing" is a
	 * free test-mode unlock so the gating UX can be exercised end to end.
	 */
	subscribed: z.boolean(),
	/** `null` until the model has been run at least once. */
	results: PlanResultsSchema.nullable(),
});

export type Assumptions = z.infer<typeof AssumptionsSchema>;
export type Facts = z.infer<typeof FactsSchema>;
export type Decisions = z.infer<typeof DecisionsSchema>;
export type Lookups = z.infer<typeof LookupsSchema>;
export type ProjectionTableConfig = z.infer<typeof ProjectionTableConfigSchema>;
export type ScenarioConfig = z.infer<typeof ScenarioConfigSchema>;
export type TouchedFields = z.infer<typeof TouchedFieldsSchema>;
export type PlanInputs = z.infer<typeof PlanInputsSchema>;
export type PlanInputsPatch = z.infer<typeof PlanInputsPatchSchema>;
export type PlanResults = z.infer<typeof PlanResultsSchema>;
export type PlanDocument = z.infer<typeof PlanDocumentSchema>;

/**
 * Emails are compared case-insensitively, so they are normalised on the way in
 * and on the way out of every query. Doing it in one place keeps the unique
 * index honest.
 */
export function normaliseEmail(email: string): string {
	return email.trim().toLowerCase();
}

/**
 * The §2 worked-example inputs. Used to seed a brand new user so the dashboard
 * has something to render before they have entered anything, and as the
 * regression fixture for §10.
 */
export const DEFAULT_PLAN_INPUTS: PlanInputs = {
	assumptions: {
		annualInflationRate: 0.02,
		annualNominalYield: 0.06,
		annualBhsRise: 5_000,
	},
	facts: {
		currentAge: 30,
		cpfSaMaAnnualInterestRate: 0.04,
		currentLiquidAssets: 866_000,
		currentSrsBalance: 54_100,
		currentSaBalance: 46_559.88,
		currentMaBalance: 75_491.95,
		monthlySaContribution: 1_035.77,
		monthlyMaContribution: 0,
		currentBhs: 75_500,
		currentMonthlySavings: 5_000,
	},
	decisions: {
		retirementAge: 45,
		annualWithdrawalRateFrom75: 0.0325,
		monthlyMortgageRetirementTo65: 5_000,
		monthlyMortgage65To75: 5_000,
		monthlyMortgageFrom75: 0,
		monthlyExpensesExcludingInsurance: 5_000,
		monthlyInsurance: 1_000,
		annualSrsTopUp: 15_300,
		annualCpfTopUp: 8_000,
		srsFirstWithdrawalAge: 65,
		safetyMargin: 0.5,
	},
	lookups: {
		monthlyCpfPayoutFrom65: 2_100,
	},
	projectionTable: {
		fromAge: 31,
		toAge: 55,
		monthlySavingsColumns: [0, 5_000, 7_500, 10_000, 11_000, 12_000, 15_000],
	},
	scenario: {
		bandPercent: 0.2,
	},
};
