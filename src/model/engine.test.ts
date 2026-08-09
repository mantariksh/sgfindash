import { describe, expect, it } from 'vitest';
import { DEFAULT_PLAN_INPUTS } from '#/db/schema';
import { solvePlan, validatePlanInputs } from './engine';
import { solveAchievableRetirementAge } from './scenarios';

/**
 * METHODOLOGY.md §10 — the regression fixture. Every figure below is copied
 * from the source document and must reproduce exactly: rates at full double
 * precision, monetary values to the cent, table cells to the nearest dollar.
 */

const results = solvePlan(DEFAULT_PLAN_INPUTS);

/** "To the cent": round half away from zero at two decimals, like the sheet. */
function cents(value: number): number {
	return Math.round(value * 100) / 100;
}

describe('§10.1 derived rates', () => {
	it('computes the annual real yield as an exact IEEE-754 double', () => {
		expect(results.rates.annualRealYield).toBe(0.03921568627450989);
	});

	it('computes the monthly real yield at full precision', () => {
		expect(results.rates.monthlyRealYield).toBe(0.0032106665865219153);
	});
});

describe('§10.2 CPF projection', () => {
	it('projects SA+MA to retirement', () => {
		expect(cents(results.cpf.balanceAtRetirement)).toBe(628_875.13);
	});

	it('projects SA+MA to 65', () => {
		expect(cents(results.cpf.balanceAt65)).toBe(1_377_942.85);
	});

	it('estimates the BHS at 65 linearly', () => {
		expect(cents(results.cpf.bhsAt65)).toBe(250_500);
	});

	it('derives the RA balance at 65', () => {
		expect(cents(results.cpf.raBalanceAt65)).toBe(1_127_442.85);
	});

	it('reproduces every end-of-year SA+MA balance', () => {
		const expected: Array<[number, number]> = [
			[30, 122_051.83],
			[31, 147_363.14],
			[32, 173_686.91],
			[33, 201_063.63],
			[34, 229_535.41],
			[35, 259_146.07],
			[36, 289_941.15],
			[37, 321_968.04],
			[38, 355_276.0],
			[39, 389_916.28],
			[40, 425_942.17],
			[41, 463_409.09],
			[42, 502_374.7],
			[43, 542_898.93],
			[44, 585_044.12],
			[45, 628_875.13],
		];
		expect(
			results.cpf.annualBalances.map(({ age, balance }) => [
				age,
				cents(balance),
			]),
		).toEqual(expected);
	});
});

describe('§10.3 SRS projection', () => {
	it('projects the SRS balance to retirement', () => {
		expect(cents(results.srs.balanceAtRetirement)).toBe(400_916.22);
	});

	it('projects the SRS balance to 65', () => {
		expect(cents(results.srs.balanceAt65)).toBe(865_301.58);
	});

	it('amortises the balance over 120 monthly withdrawals', () => {
		expect(cents(results.srs.monthlyWithdrawal)).toBe(8_700.35);
	});
});

describe('§10.4 backward solve', () => {
	it('nets the CPF payout out of 75+ expenses', () => {
		expect(cents(results.phases.from75.monthlyExpensesNetOfCpfPayout)).toBe(
			3_900,
		);
	});

	it('capitalises the 75+ perpetuity', () => {
		expect(cents(results.phases.from75.netWorthNeeded)).toBe(1_440_000);
	});

	it('sums gross expenses for 65→75', () => {
		expect(cents(results.phases.from65To75.totalMonthlyExpenses)).toBe(11_000);
	});

	it('computes the unrounded monthly investment draw for 65→75', () => {
		// §7 warns to keep the unrounded 199.6496…, displayed as $199.65.
		expect(cents(results.phases.from65To75.monthlyInvestmentDraw)).toBe(199.65);
	});

	it('discounts back to the net worth needed at 65', () => {
		expect(cents(results.phases.from65To75.netWorthNeeded)).toBe(1_000_035.71);
	});

	it('sums gross expenses for retirement→65', () => {
		expect(cents(results.phases.retirementTo65.totalMonthlyExpenses)).toBe(
			11_000,
		);
	});

	it('discounts back to the savings needed at retirement', () => {
		expect(cents(results.phases.retirementTo65.netWorthNeeded)).toBe(
			2_302_031.91,
		);
	});

	it('applies the safety margin once to the retirement target', () => {
		expect(cents(results.solve.targetNetWorth)).toBe(3_453_047.86);
	});

	it('compounds current liquid assets to retirement', () => {
		expect(cents(results.solve.projectedLiquidAssetsAtRetirement)).toBe(
			1_542_067.18,
		);
	});

	it('solves the exact savings needed per month', () => {
		expect(cents(results.solve.monthlySavingsRequired)).toBe(7_859.22);
	});
});

describe('§10.6 savings-rate table', () => {
	// [age, $0, $5,000, $7,500, $10,000, $11,000, $12,000, $15,000]
	const expectedTable: number[][] = [
		[31, 899_961, 961_032, 991_567, 1_022_103, 1_034_317, 1_046_531, 1_083_174],
		[
			32, 935_253, 1_059_790, 1_122_059, 1_184_327, 1_209_234, 1_234_142,
			1_308_864,
		],
		[
			33, 971_930, 1_162_422, 1_257_667, 1_352_913, 1_391_011, 1_429_110,
			1_543_405,
		],
		[
			34, 1_010_045, 1_269_078, 1_398_594, 1_528_110, 1_579_917, 1_631_723,
			1_787_143,
		],
		[
			35, 1_049_654, 1_379_916, 1_545_047, 1_710_178, 1_776_231, 1_842_283,
			2_040_440,
		],
		[
			36, 1_090_817, 1_495_102, 1_697_244, 1_899_386, 1_980_243, 2_061_100,
			2_303_670,
		],
		[
			37, 1_133_595, 1_614_804, 1_855_409, 2_096_013, 2_192_255, 2_288_497,
			2_577_223,
		],
		[
			38, 1_178_049, 1_739_201, 2_019_776, 2_300_352, 2_412_582, 2_524_812,
			2_861_503,
		],
		[
			39, 1_224_247, 1_868_475, 2_190_590, 2_512_704, 2_641_549, 2_770_395,
			3_156_932,
		],
		[
			40, 1_272_257, 2_002_820, 2_368_101, 2_733_383, 2_879_496, 3_025_608,
			3_463_946,
		],
		[
			41, 1_322_149, 2_142_433, 2_552_575, 2_962_716, 3_126_773, 3_290_830,
			3_783_000,
		],
		[
			42, 1_373_998, 2_287_521, 2_744_282, 3_201_043, 3_383_748, 3_566_452,
			4_114_566,
		],
		[
			43, 1_427_881, 2_438_298, 2_943_507, 3_448_716, 3_650_800, 3_852_883,
			4_459_134,
		],
		[
			44, 1_483_876, 2_594_989, 3_150_545, 3_706_102, 3_928_324, 4_150_547,
			4_817_215,
		],
		[
			45, 1_542_067, 2_757_824, 3_365_703, 3_973_581, 4_216_732, 4_459_884,
			5_189_338,
		],
		[
			46, 1_602_540, 2_927_045, 3_589_297, 4_251_550, 4_516_451, 4_781_352,
			5_576_054,
		],
		[
			47, 1_665_385, 3_102_902, 3_821_661, 4_540_419, 4_827_922, 5_115_426,
			5_977_936,
		],
		[
			48, 1_730_694, 3_285_655, 4_063_136, 4_840_617, 5_151_609, 5_462_601,
			6_395_578,
		],
		[
			49, 1_798_565, 3_475_576, 4_314_081, 5_152_586, 5_487_989, 5_823_391,
			6_829_597,
		],
		[
			50, 1_869_097, 3_672_944, 4_574_867, 5_476_791, 5_837_560, 6_198_329,
			7_280_638,
		],
		[
			51, 1_942_395, 3_878_052, 4_845_880, 5_813_709, 6_200_840, 6_587_971,
			7_749_366,
		],
		[
			52, 2_018_567, 4_091_203, 5_127_521, 6_163_839, 6_578_366, 6_992_893,
			8_236_475,
		],
		[
			53, 2_097_726, 4_312_713, 5_420_207, 6_527_700, 6_970_697, 7_413_695,
			8_742_687,
		],
		[
			54, 2_179_990, 4_542_910, 5_724_370, 6_905_830, 7_378_414, 7_850_998,
			9_268_750,
		],
		[
			55, 2_265_480, 4_782_134, 6_040_462, 7_298_789, 7_802_120, 8_305_451,
			9_815_443,
		],
	];

	it('reproduces every cell rounded to the nearest dollar', () => {
		const actual = results.projectionTable.rows.map((row) => [
			row.age,
			...row.netWorth.map((value) => Math.round(value)),
		]);
		expect(actual).toEqual(expectedTable);
	});
});

describe('input validation', () => {
	it('rejects a retirement age before the current age', () => {
		const inputs = structuredClone(DEFAULT_PLAN_INPUTS);
		inputs.decisions.retirementAge = 29;
		expect(validatePlanInputs(inputs)).toHaveLength(1);
		expect(() => solvePlan(inputs)).toThrow(/retirement age/i);
	});

	it('rejects an SRS withdrawal age before retirement', () => {
		const inputs = structuredClone(DEFAULT_PLAN_INPUTS);
		inputs.decisions.retirementAge = 66;
		expect(validatePlanInputs(inputs)).toHaveLength(1);
	});

	it('accepts retiring this year (zero accumulation months)', () => {
		const inputs = structuredClone(DEFAULT_PLAN_INPUTS);
		inputs.decisions.retirementAge = inputs.facts.currentAge;
		const solved = solvePlan(inputs);
		// $866k grown zero months cannot meet a multi-million target: no monthly
		// amount closes a zero-month gap.
		expect(solved.solve.monthlySavingsRequired).toBe(Number.POSITIVE_INFINITY);
	});
});

describe('scenario retirement-age solve', () => {
	it('is consistent with §9.2: saving the exact required amount retires at the planned age or earlier', () => {
		const age = solveAchievableRetirementAge(
			DEFAULT_PLAN_INPUTS,
			results.solve.monthlySavingsRequired,
		);
		expect(age).not.toBeNull();
		expect(age as number).toBeLessThanOrEqual(
			DEFAULT_PLAN_INPUTS.decisions.retirementAge,
		);
	});

	it('never claims an achievable age earlier than the money supports', () => {
		// Saving nothing, the fixture's $866k cannot fund the $3.45M target at 45.
		const age = solveAchievableRetirementAge(DEFAULT_PLAN_INPUTS, 0);
		expect(age === null || age > 45).toBe(true);
	});
});
