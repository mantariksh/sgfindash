/**
 * A *display-only* cross-check on the hand-entered CPF LIFE payout.
 *
 * METHODOLOGY.md §2.4 quotes the spreadsheet's own note: "Need to go to this
 * link and check that the required CPF savings for this payout is less than the
 * RA balance at 65 in the CPF sheet." §4 exists purely to serve that check —
 * the payout is read off the official estimator and is never derived (Known
 * imperfection 2). Nothing in this file feeds `solvePlan`; deriving the payout
 * properly is ROADMAP item M4.
 *
 * Calibration — CPF LIFE Standard Plan, members turning 55 in 2026, payouts
 * from 65. CPF publishes the retirement sums at 55 and their estimated payouts;
 * the sums are grown at the 4% floor rate over the ten years to 65 so the
 * anchors are expressed against a balance *at 65*, which is what §4 projects:
 *
 *   BRS  S$110,200 @55 → S$163,120 @65 → about S$950/month
 *   FRS  S$220,400 @55 → S$326,240 @65 → about S$1,780/month
 *   ERS  S$440,800 @55 → S$652,480 @65 → about S$3,440/month
 *
 * The three anchors are collinear to within a few dollars, so a straight line
 * through the BRS and ERS points reproduces the FRS point exactly. It is an
 * approximation of a published table, quoted to the nearest S$10 and only ever
 * shown as "about" — never as a model input.
 *
 * Sources: cpf.gov.sg retirement sums and CPF LIFE payout estimates for 2026.
 */

/** The 2026 retirement sums, compounded from age 55 to 65 at the 4% floor. */
const BRS_AT_65 = 110_200 * 1.04 ** 10;
const ERS_AT_65 = 440_800 * 1.04 ** 10;

const PAYOUT_AT_BRS = 950;
const PAYOUT_AT_ERS = 3_440;

const SLOPE = (PAYOUT_AT_ERS - PAYOUT_AT_BRS) / (ERS_AT_65 - BRS_AT_65);
const INTERCEPT = PAYOUT_AT_BRS - SLOPE * BRS_AT_65;

/** Cohort year the calibration above was taken for — surfaced in the UI. */
export const CPF_PARAMETERS_YEAR = 2026;

export type CrossCheckStatus =
	/** The projected RA plausibly backs the payout the user entered. */
	| 'consistent'
	/** The entered payout looks higher than this RA could support. */
	| 'payout-high'
	/** The entered payout looks lower than this RA could support. */
	| 'payout-low'
	/** RA is above the ERS — CPF LIFE cannot be funded beyond the ERS. */
	| 'above-ers'
	/** RA is below the BRS — outside the published payout range. */
	| 'below-brs';

export interface CpfLifeCrossCheck {
	status: CrossCheckStatus;
	/** Payout the projected RA implies, or `null` outside the calibrated range. */
	impliedMonthlyPayout: number | null;
	/** The largest RA that CPF LIFE will annuitise, for the "above ERS" case. */
	ersAt65: number;
}

/**
 * Compare the hand-entered payout against the projected RA balance. The
 * tolerance is deliberately loose (±12%): this is a "does this look about
 * right" check on a figure the user copied from the official estimator, not a
 * second model competing with it.
 */
export function crossCheckCpfLife(
	raBalanceAt65: number,
	enteredMonthlyPayout: number,
): CpfLifeCrossCheck {
	if (raBalanceAt65 > ERS_AT_65) {
		return {
			status: 'above-ers',
			impliedMonthlyPayout: PAYOUT_AT_ERS,
			ersAt65: ERS_AT_65,
		};
	}
	if (raBalanceAt65 < BRS_AT_65) {
		return {
			status: 'below-brs',
			impliedMonthlyPayout: null,
			ersAt65: ERS_AT_65,
		};
	}

	const implied = SLOPE * raBalanceAt65 + INTERCEPT;
	const ratio = enteredMonthlyPayout / implied;
	const status: CrossCheckStatus =
		ratio > 1.12 ? 'payout-high' : ratio < 0.88 ? 'payout-low' : 'consistent';

	return { status, impliedMonthlyPayout: implied, ersAt65: ERS_AT_65 };
}

/**
 * §4's projection splits into what was paid in and what the 4% floor rate
 * added. Both come straight off the engine's annual balance series so the split
 * cannot drift from the projection it describes.
 */
export function contributionInterestSplit(
	annualBalances: Array<{ age: number; balance: number }>,
	annualContribution: number,
): {
	opening: number;
	contributions: number;
	interest: number;
	closing: number;
} {
	const opening = annualBalances[0]?.balance ?? 0;
	const closing = annualBalances[annualBalances.length - 1]?.balance ?? opening;
	const years = Math.max(0, annualBalances.length - 1);
	const contributions = annualContribution * years;
	return {
		opening,
		contributions,
		interest: closing - opening - contributions,
		closing,
	};
}
