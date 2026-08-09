import type { PlanInputs } from '#/db/schema';
import { projectedNetWorthAtAge, solvePlan } from './engine';

/**
 * The dashboard's savings scenario graph (UX.md): three net-worth
 * trajectories — the user's current savings rate plus a band above and below —
 * each labelled with the retirement age that savings rate achieves.
 */

export type ScenarioKey = 'lower' | 'current' | 'higher';

export interface ScenarioLine {
	key: ScenarioKey;
	monthlySavings: number;
	/**
	 * Earliest whole age at which the projected liquid net worth reaches the
	 * retirement target *for retiring at that age* (target and CPF/SRS
	 * projections are re-solved per candidate age, since contributions stop at
	 * retirement). `null` when the target is not reached by the first SRS
	 * withdrawal age — the model cannot represent retiring after that (§1).
	 */
	achievableRetirementAge: number | null;
	trajectory: Array<{ age: number; netWorth: number }>;
}

export function solveAchievableRetirementAge(
	inputs: PlanInputs,
	monthlySavings: number,
): number | null {
	const lastAge = inputs.decisions.srsFirstWithdrawalAge;
	for (let age = inputs.facts.currentAge; age <= lastAge; age++) {
		const candidate: PlanInputs = {
			...inputs,
			decisions: { ...inputs.decisions, retirementAge: age },
		};
		const { solve } = solvePlan(candidate);
		if (
			projectedNetWorthAtAge(inputs, age, monthlySavings) >=
			solve.targetNetWorth
		) {
			return age;
		}
	}
	return null;
}

export function computeScenarios(inputs: PlanInputs): ScenarioLine[] {
	const band = inputs.scenario.bandPercent;
	const current = inputs.facts.currentMonthlySavings;
	const definitions: Array<{ key: ScenarioKey; monthlySavings: number }> = [
		{ key: 'lower', monthlySavings: current * (1 - band) },
		{ key: 'current', monthlySavings: current },
		{ key: 'higher', monthlySavings: current * (1 + band) },
	];

	const fromAge = inputs.facts.currentAge;
	const toAge = inputs.decisions.srsFirstWithdrawalAge;

	return definitions.map(({ key, monthlySavings }) => {
		const trajectory: Array<{ age: number; netWorth: number }> = [];
		for (let age = fromAge; age <= toAge; age++) {
			trajectory.push({
				age,
				netWorth: projectedNetWorthAtAge(inputs, age, monthlySavings),
			});
		}
		return {
			key,
			monthlySavings,
			achievableRetirementAge: solveAchievableRetirementAge(
				inputs,
				monthlySavings,
			),
			trajectory,
		};
	});
}
