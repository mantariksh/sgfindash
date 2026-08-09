import type { PlanInputs } from '#/db/schema';

/**
 * Pure implementation of METHODOLOGY.md §3–§9. No I/O, no rounding: every
 * figure is computed at full IEEE-754 double precision and rounding is left to
 * the display layer (§3's warning: a rounded intermediate like `0.0032` breaks
 * every downstream number). Arithmetic follows the §11 reference
 * implementation's operation order so §10 reproduces to the cent — the test
 * suite in engine.test.ts is the regression fixture.
 *
 * Known imperfections (METHODOLOGY.md) are reproduced deliberately, not fixed.
 */

/** Bump when a formula changes so stored results can be told apart. */
export const ENGINE_VERSION = 'methodology-1';

/**
 * §5.3 The SRS balance is amortised to zero over a fixed 10-year window. The
 * methodology treats this as a constant, not a rule-derived value (Known
 * imperfection 6).
 */
export const SRS_WITHDRAWAL_YEARS = 10;

export interface EngineResults {
	/** §3 Derived rates. */
	rates: {
		annualRealYield: number;
		monthlyRealYield: number;
	};
	/** §4 CPF projection (nominal — Known imperfection 1). */
	cpf: {
		balanceAtRetirement: number;
		balanceAt65: number;
		bhsAt65: number;
		raBalanceAt65: number;
		/** §10.2 end-of-year SA+MA balances, first entry is the starting balance. */
		annualBalances: Array<{ age: number; balance: number }>;
	};
	/** §5 SRS projection (real dollars). */
	srs: {
		balanceAtRetirement: number;
		balanceAt65: number;
		monthlyWithdrawal: number;
	};
	/** §6–§8 backward solve, one entry per phase. */
	phases: {
		from75: {
			monthlyExpensesNetOfCpfPayout: number;
			netWorthNeeded: number;
		};
		from65To75: {
			totalMonthlyExpenses: number;
			monthlyInvestmentDraw: number;
			netWorthNeeded: number;
		};
		retirementTo65: {
			totalMonthlyExpenses: number;
			netWorthNeeded: number;
		};
	};
	/** §9 Today → retirement. */
	solve: {
		targetNetWorth: number;
		projectedLiquidAssetsAtRetirement: number;
		/**
		 * §9.2 The answer. `Infinity` when retirement is this year and the target
		 * is not already met — no monthly amount can close a zero-month gap.
		 */
		monthlySavingsRequired: number;
	};
	/** §9.3 savings-rate grid, unrounded. */
	projectionTable: {
		monthlySavingsColumns: number[];
		rows: Array<{ age: number; netWorth: number[] }>;
	};
}

/**
 * The model's structural age ordering: accumulate until retirement, draw down
 * until the first SRS withdrawal, then the SRS window, then the perpetuity
 * (§1). Inputs that break the ordering have no meaning in this model, so they
 * are rejected rather than silently producing negative loop counts.
 */
export function validatePlanInputs(inputs: PlanInputs): string[] {
	const issues: string[] = [];
	const { facts, decisions } = inputs;
	if (decisions.retirementAge < facts.currentAge) {
		issues.push('Retirement age must not be before your current age.');
	}
	if (decisions.srsFirstWithdrawalAge < decisions.retirementAge) {
		issues.push('First SRS withdrawal must not be before retirement.');
	}
	return issues;
}

/** §3 real yield per year and per month (Fisher equation, geometric monthly). */
export function deriveRates(inputs: PlanInputs): {
	annualRealYield: number;
	monthlyRealYield: number;
} {
	const { annualNominalYield, annualInflationRate } = inputs.assumptions;
	const annualRealYield =
		(1 + annualNominalYield) / (1 + annualInflationRate) - 1;
	const monthlyRealYield = (1 + annualRealYield) ** (1 / 12) - 1;
	return { annualRealYield, monthlyRealYield };
}

/**
 * §9.3 "what will my net worth be at age `age` if I save `monthlySavings` per
 * month" — liquid assets compounded monthly plus an ordinary annuity of the
 * savings. Unrounded; the table displays it rounded to the nearest dollar.
 */
export function projectedNetWorthAtAge(
	inputs: PlanInputs,
	age: number,
	monthlySavings: number,
): number {
	const { monthlyRealYield: r } = deriveRates(inputs);
	const n = (age - inputs.facts.currentAge) * 12;
	const growth = (1 + r) ** n;
	return (
		inputs.facts.currentLiquidAssets * growth +
		(monthlySavings * (growth - 1)) / r
	);
}

export function solvePlan(inputs: PlanInputs): EngineResults {
	const issues = validatePlanInputs(inputs);
	if (issues.length > 0) {
		throw new Error(`Invalid plan inputs: ${issues.join(' ')}`);
	}

	const { facts, decisions, lookups } = inputs;
	const rates = deriveRates(inputs);
	const { annualRealYield: R, monthlyRealYield: r } = rates;

	const srsStartAge = decisions.srsFirstWithdrawalAge;
	const yearsToRetirement = decisions.retirementAge - facts.currentAge;

	// --- §4 CPF: annual compounding, contributions credited at end of year ---
	// SA and MA earn the same rate, so the combined pot is grown as one balance
	// (§4's stated assumption: MA overflow lands in SA).
	let cpf = facts.currentSaBalance + facts.currentMaBalance;
	const annualBalances = [{ age: facts.currentAge, balance: cpf }];
	for (let age = facts.currentAge + 1; age <= decisions.retirementAge; age++) {
		cpf =
			cpf * (1 + facts.cpfSaMaAnnualInterestRate) +
			facts.monthlySaContribution * 12 +
			facts.monthlyMaContribution * 12 +
			decisions.annualCpfTopUp;
		annualBalances.push({ age, balance: cpf });
	}
	const cpfAtRetirement = cpf;
	const cpfAt65 =
		cpfAtRetirement *
		(1 + facts.cpfSaMaAnnualInterestRate) **
			(srsStartAge - decisions.retirementAge);
	// §4.3 BHS grows linearly, not geometrically.
	const bhsAt65 =
		facts.currentBhs +
		inputs.assumptions.annualBhsRise * (srsStartAge - facts.currentAge);
	const raBalanceAt65 = cpfAt65 - bhsAt65;

	// --- §5 SRS: annual compounding in, monthly amortisation out ---
	let srs = facts.currentSrsBalance;
	for (let k = 0; k < yearsToRetirement; k++) {
		srs = srs * (1 + R) + decisions.annualSrsTopUp;
	}
	const srsAtRetirement = srs;
	const srsAt65 =
		srsAtRetirement * (1 + R) ** (srsStartAge - decisions.retirementAge);
	const srsMonths = SRS_WITHDRAWAL_YEARS * 12;
	const srsMonthlyWithdrawal = (srsAt65 * r) / (1 - (1 + r) ** -srsMonths);

	// --- §6 from 75: perpetuity at the safe withdrawal rate ---
	const expensesFrom75 =
		decisions.monthlyMortgageFrom75 +
		decisions.monthlyExpensesExcludingInsurance +
		decisions.monthlyInsurance -
		lookups.monthlyCpfPayoutFrom65;
	const netWorthAt75 =
		(expensesFrom75 * 12) / decisions.annualWithdrawalRateFrom75;

	// --- §7 65 → 75: CPF LIFE + SRS + a top-up draw from investments ---
	const expenses65To75 =
		decisions.monthlyMortgage65To75 +
		decisions.monthlyExpensesExcludingInsurance +
		decisions.monthlyInsurance;
	const investmentDraw65To75 =
		expenses65To75 - lookups.monthlyCpfPayoutFrom65 - srsMonthlyWithdrawal;
	const netWorthAt65 =
		netWorthAt75 / (1 + r) ** srsMonths +
		(investmentDraw65To75 * (1 - (1 + r) ** -srsMonths)) / r;

	// --- §8 retirement → 65: everything comes out of investments ---
	const expensesRetirementTo65 =
		decisions.monthlyMortgageRetirementTo65 +
		decisions.monthlyExpensesExcludingInsurance +
		decisions.monthlyInsurance;
	const monthsRetirementTo65 = (srsStartAge - decisions.retirementAge) * 12;
	const netWorthAtRetirement =
		netWorthAt65 / (1 + r) ** monthsRetirementTo65 +
		(expensesRetirementTo65 * (1 - (1 + r) ** -monthsRetirementTo65)) / r;

	// --- §9 today → retirement ---
	const targetNetWorth = netWorthAtRetirement * (1 + decisions.safetyMargin);
	const monthsToRetirement = yearsToRetirement * 12;
	const projectedLiquidAssetsAtRetirement =
		facts.currentLiquidAssets * (1 + r) ** monthsToRetirement;
	const monthlySavingsRequired =
		monthsToRetirement === 0
			? projectedLiquidAssetsAtRetirement >= targetNetWorth
				? 0
				: Number.POSITIVE_INFINITY
			: ((targetNetWorth - projectedLiquidAssetsAtRetirement) * r) /
				((1 + r) ** monthsToRetirement - 1);

	// --- §9.3 savings-rate grid ---
	// Rows for ages already behind the user are meaningless (negative months),
	// so the configured range is clamped to start after the current age.
	const { fromAge, toAge, monthlySavingsColumns } = inputs.projectionTable;
	const firstRowAge = Math.max(fromAge, facts.currentAge + 1);
	const lastRowAge = Math.max(toAge, firstRowAge);
	const tableRows: Array<{ age: number; netWorth: number[] }> = [];
	for (let age = firstRowAge; age <= lastRowAge; age++) {
		tableRows.push({
			age,
			netWorth: monthlySavingsColumns.map((savings) =>
				projectedNetWorthAtAge(inputs, age, savings),
			),
		});
	}

	return {
		rates,
		cpf: {
			balanceAtRetirement: cpfAtRetirement,
			balanceAt65: cpfAt65,
			bhsAt65,
			raBalanceAt65,
			annualBalances,
		},
		srs: {
			balanceAtRetirement: srsAtRetirement,
			balanceAt65: srsAt65,
			monthlyWithdrawal: srsMonthlyWithdrawal,
		},
		phases: {
			from75: {
				monthlyExpensesNetOfCpfPayout: expensesFrom75,
				netWorthNeeded: netWorthAt75,
			},
			from65To75: {
				totalMonthlyExpenses: expenses65To75,
				monthlyInvestmentDraw: investmentDraw65To75,
				netWorthNeeded: netWorthAt65,
			},
			retirementTo65: {
				totalMonthlyExpenses: expensesRetirementTo65,
				netWorthNeeded: netWorthAtRetirement,
			},
		},
		solve: {
			targetNetWorth,
			projectedLiquidAssetsAtRetirement,
			monthlySavingsRequired,
		},
		projectionTable: {
			monthlySavingsColumns: [...monthlySavingsColumns],
			rows: tableRows,
		},
	};
}
