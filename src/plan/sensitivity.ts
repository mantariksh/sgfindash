import type { PlanInputs } from '#/db/schema';
import { solvePlan } from '#/model/engine';
import { solveAchievableRetirementAge } from '#/model/scenarios';
import { type FieldDef, fieldsForTab, type TabKey } from './fields';

/**
 * Per-assumption sensitivity for the Assumptions tab (design/stitch
 * 06-tab-assumptions): "+1% → retire 4 years later".
 *
 * The audience builds spreadsheets and will not trust a number they cannot
 * audit, so the assumptions surface has to answer "how much does this one
 * matter?" without making them guess. Each readout is produced by re-running
 * the real model with that single assumption nudged — no separate
 * approximation that could disagree with the engine.
 *
 * When retirement age does not move (it is a whole number of years, so small
 * nudges often round away) the readout falls back to the monthly savings goal,
 * which is continuous. "Minor impact" is only shown when neither moves.
 */

/** How far to nudge each assumption, and how to describe the nudge. */
const NUDGE: Record<
	string,
	{ delta: number; label: (sign: 1 | -1) => string }
> = {
	annualInflationRate: {
		delta: 0.01,
		label: (sign) => `${sign > 0 ? '+' : '−'}1%`,
	},
	annualNominalYield: {
		delta: 0.01,
		label: (sign) => `${sign > 0 ? '+' : '−'}1%`,
	},
	annualBhsRise: {
		delta: 1_000,
		label: (sign) => `${sign > 0 ? '+' : '−'}S$1,000`,
	},
	annualWithdrawalRateFrom75: {
		delta: 0.005,
		label: (sign) => `${sign > 0 ? '+' : '−'}0.5%`,
	},
	safetyMargin: {
		delta: 0.1,
		label: (sign) => `${sign > 0 ? '+' : '−'}10%`,
	},
};

export interface SensitivityReadout {
	/** e.g. "+1% → retire 4 years later". */
	label: string;
	/** 0–1, for the bar that sits under the label. Never the only signal. */
	magnitude: number;
	/** Which way the plan moved — worse for the user, better, or neither. */
	direction: 'worse' | 'better' | 'none';
}

export interface FieldSensitivity {
	up: SensitivityReadout;
	down: SensitivityReadout;
}

function perturb(
	inputs: PlanInputs,
	def: FieldDef,
	amount: number,
): PlanInputs | null {
	const section = inputs[def.section] as Record<string, number>;
	const next: PlanInputs = {
		...inputs,
		[def.section]: { ...section, [def.field]: section[def.field] + amount },
	};
	try {
		solvePlan(next);
		return next;
	} catch {
		return null;
	}
}

function readout(
	baseAge: number | null,
	baseGoal: number,
	inputs: PlanInputs | null,
	nudgeLabel: string,
): SensitivityReadout {
	if (inputs === null) {
		return {
			label: `${nudgeLabel} → not applicable`,
			magnitude: 0,
			direction: 'none',
		};
	}

	const age = solveAchievableRetirementAge(
		inputs,
		inputs.facts.currentMonthlySavings,
	);
	if (baseAge !== null && age !== null && age !== baseAge) {
		const years = age - baseAge;
		const word = years > 0 ? 'later' : 'earlier';
		const count = Math.abs(years);
		return {
			label: `${nudgeLabel} → retire ${count} year${count === 1 ? '' : 's'} ${word}`,
			// Five years is a whole different retirement; treat it as the full bar.
			magnitude: Math.min(1, count / 5),
			direction: years > 0 ? 'worse' : 'better',
		};
	}

	const goal = solvePlan(inputs).solve.monthlySavingsRequired;
	if (Number.isFinite(goal) && Number.isFinite(baseGoal) && baseGoal !== 0) {
		const share = (goal - baseGoal) / Math.abs(baseGoal);
		if (Math.abs(share) >= 0.01) {
			const pct = Math.round(Math.abs(share) * 100);
			return {
				label: `${nudgeLabel} → save ${pct}% ${share > 0 ? 'more' : 'less'} each month`,
				magnitude: Math.min(1, Math.abs(share) / 0.5),
				direction: share > 0 ? 'worse' : 'better',
			};
		}
	}

	return {
		label: `${nudgeLabel} → minor impact`,
		magnitude: 0,
		direction: 'none',
	};
}

/**
 * How much of the answer is riding on a locked tab's assumed figures.
 *
 * UX.md: locked tabs still feed the model, so a free user's property and SRS
 * numbers aren't blank — they're *assumed*. Naming the size of that assumption
 * ("this moves your retirement age by about 3 years") is a far sharper pitch
 * than a generic upgrade prompt, and it keeps the completeness meter honest
 * rather than turning it into a nag.
 *
 * The bound is the swing in achievable retirement age between the seeded
 * figures and those figures at zero — i.e. how wrong the answer could be if the
 * guess is wrong. Returns `null` when the tab has no monetary assumption, or
 * when either end of the swing is unreachable and the comparison would be
 * meaningless.
 */
export function lockedTabCostYears(
	inputs: PlanInputs,
	tab: TabKey,
): number | null {
	const money = fieldsForTab(tab).filter((def) => def.kind === 'money');
	if (money.length === 0) return null;
	if (money.every((def) => fieldOf(inputs, def) === 0)) return null;

	const zeroed = structuredClone(inputs);
	for (const def of money) {
		(zeroed[def.section] as Record<string, number>)[def.field] = 0;
	}

	try {
		const savings = inputs.facts.currentMonthlySavings;
		const base = solveAchievableRetirementAge(inputs, savings);
		const without = solveAchievableRetirementAge(zeroed, savings);
		if (base === null || without === null) return null;
		const years = Math.abs(without - base);
		return years === 0 ? null : years;
	} catch {
		return null;
	}
}

function fieldOf(inputs: PlanInputs, def: FieldDef): number {
	return (inputs[def.section] as Record<string, number>)[def.field];
}

/**
 * Sensitivity for a whole set of assumptions at once. The baseline solve is
 * shared across every field — it is by far the most expensive part, and
 * re-deriving it per row made typing on this tab feel heavy.
 */
export function computeSensitivities(
	inputs: PlanInputs,
	defs: FieldDef[],
): Map<string, FieldSensitivity> {
	const out = new Map<string, FieldSensitivity>();

	let baseAge: number | null;
	let baseGoal: number;
	try {
		baseAge = solveAchievableRetirementAge(
			inputs,
			inputs.facts.currentMonthlySavings,
		);
		baseGoal = solvePlan(inputs).solve.monthlySavingsRequired;
	} catch {
		return out;
	}

	for (const def of defs) {
		const nudge = NUDGE[def.field];
		if (!nudge) continue;
		out.set(`${def.section}.${def.field}`, {
			up: readout(
				baseAge,
				baseGoal,
				perturb(inputs, def, nudge.delta),
				nudge.label(1),
			),
			down: readout(
				baseAge,
				baseGoal,
				perturb(inputs, def, -nudge.delta),
				nudge.label(-1),
			),
		});
	}

	return out;
}
