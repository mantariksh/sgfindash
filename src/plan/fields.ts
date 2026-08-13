import {
	DEFAULT_PLAN_INPUTS,
	type PlanInputs,
	type TouchedFields,
} from '#/db/schema';

/**
 * Single source of truth for how METHODOLOGY.md's input set maps onto UX.md's
 * seven tabs. Drives the tab forms, the per-tab completion indicators, the
 * plan-completeness meter and its checklist, staleness prompts, and CSV
 * export.
 *
 * Tier split (UX.md): Income / Expenses / CPF are free; SRS / Property /
 * Other assets / Assumptions are gated. Locked tabs still feed the model —
 * their seeded values are *assumed*, and the locked panel says so explicitly.
 */

export type TabKey =
	| 'income'
	| 'expenses'
	| 'cpf'
	| 'srs'
	| 'property'
	| 'otherAssets'
	| 'assumptions';

export interface TabDef {
	key: TabKey;
	label: string;
	free: boolean;
	/** One-line framing shown at the top of the tab. */
	description: string;
}

export const TABS: TabDef[] = [
	{
		key: 'income',
		label: 'Income',
		free: true,
		description:
			'You, your timeline, and what you put away each month. The model solves for the savings you need — this is where you tell it what you actually save.',
	},
	{
		key: 'expenses',
		label: 'Expenses',
		free: true,
		description:
			'What your life costs per month, in today’s dollars. Applied flat across every phase of the plan.',
	},
	{
		key: 'cpf',
		label: 'CPF',
		free: true,
		description:
			'Special and MediSave account balances and contributions, projected to a Retirement Account at 65. The CPF LIFE payout is read off the official estimator, not derived.',
	},
	{
		key: 'srs',
		label: 'SRS',
		free: false,
		description:
			'Supplementary Retirement Scheme balance and top-ups, drawn down to zero over the 10 years after your first withdrawal.',
	},
	{
		key: 'property',
		label: 'Property',
		free: false,
		description:
			'Monthly mortgage payments per phase of the plan. The model treats these as flat amounts, not an amortisation schedule.',
	},
	{
		key: 'otherAssets',
		label: 'Other assets',
		free: false,
		description:
			'Liquid, investable assets outside CPF and SRS — the pot your monthly savings grow.',
	},
	{
		key: 'assumptions',
		label: 'Assumptions',
		free: false,
		description:
			'The model is not a black box: these are every market assumption and buffer behind your numbers, and how much each one is actually moving the answer.',
	},
];

export type SectionKey = keyof Pick<
	PlanInputs,
	'assumptions' | 'facts' | 'decisions' | 'lookups'
>;

export interface FieldDef {
	section: SectionKey;
	field: string;
	tab: TabKey;
	label: string;
	/** Shown under the input; keep to one sentence. */
	help?: string;
	/** 'money' renders S$, 'rate' renders %, 'age' renders whole years. */
	kind: 'money' | 'rate' | 'age';
	min?: number;
	max?: number;
	step?: number;
}

export const FIELDS: FieldDef[] = [
	// --- Income (free) ---------------------------------------------------------
	{
		section: 'facts',
		field: 'currentAge',
		tab: 'income',
		label: 'Current age',
		kind: 'age',
		min: 18,
		max: 64,
	},
	{
		section: 'decisions',
		field: 'retirementAge',
		tab: 'income',
		label: 'Target retirement age',
		help: 'The model plans your last paycheck for this age. Must be 65 or earlier.',
		kind: 'age',
		min: 18,
		max: 65,
	},
	{
		section: 'facts',
		field: 'currentMonthlySavings',
		tab: 'income',
		label: 'Current monthly savings',
		help: 'What you actually put away each month today — the scenario graph compares this against saving more or less.',
		kind: 'money',
	},
	// --- Expenses (free) -------------------------------------------------------
	{
		section: 'decisions',
		field: 'monthlyExpensesExcludingInsurance',
		tab: 'expenses',
		label: 'Monthly expenses (excluding insurance)',
		kind: 'money',
	},
	{
		section: 'decisions',
		field: 'monthlyInsurance',
		tab: 'expenses',
		label: 'Monthly insurance premiums',
		kind: 'money',
	},
	// --- CPF (free) ------------------------------------------------------------
	{
		section: 'facts',
		field: 'currentSaBalance',
		tab: 'cpf',
		label: 'Special Account balance',
		kind: 'money',
	},
	{
		section: 'facts',
		field: 'currentMaBalance',
		tab: 'cpf',
		label: 'MediSave balance',
		kind: 'money',
	},
	{
		section: 'facts',
		field: 'monthlySaContribution',
		tab: 'cpf',
		label: 'Monthly SA contribution',
		help: 'The compulsory contribution from your payslip.',
		kind: 'money',
	},
	{
		section: 'facts',
		field: 'monthlyMaContribution',
		tab: 'cpf',
		label: 'Monthly MediSave contribution',
		help: 'Zero if your MediSave already sits at the Basic Healthcare Sum.',
		kind: 'money',
	},
	{
		section: 'facts',
		field: 'currentBhs',
		tab: 'cpf',
		label: 'Current Basic Healthcare Sum',
		kind: 'money',
	},
	{
		section: 'facts',
		field: 'cpfSaMaAnnualInterestRate',
		tab: 'cpf',
		label: 'SA / MA interest rate',
		kind: 'rate',
	},
	{
		section: 'decisions',
		field: 'annualCpfTopUp',
		tab: 'cpf',
		label: 'Annual cash top-up to CPF',
		kind: 'money',
	},
	{
		section: 'lookups',
		field: 'monthlyCpfPayoutFrom65',
		tab: 'cpf',
		label: 'Monthly CPF LIFE payout from 65',
		help: 'Read this off the CPF LIFE payout estimator — the model checks it against your projected Retirement Account but does not derive it.',
		kind: 'money',
	},
	// --- SRS (paid) ------------------------------------------------------------
	{
		section: 'facts',
		field: 'currentSrsBalance',
		tab: 'srs',
		label: 'Current SRS balance',
		kind: 'money',
	},
	{
		section: 'decisions',
		field: 'annualSrsTopUp',
		tab: 'srs',
		label: 'Annual SRS top-up',
		kind: 'money',
	},
	{
		section: 'decisions',
		field: 'srsFirstWithdrawalAge',
		tab: 'srs',
		label: 'Age of first SRS withdrawal',
		help: 'Withdrawals then run for 10 years. Also the age CPF LIFE payouts start in this model.',
		kind: 'age',
		min: 62,
		max: 70,
	},
	// --- Property (paid) -------------------------------------------------------
	{
		section: 'decisions',
		field: 'monthlyMortgageRetirementTo65',
		tab: 'property',
		label: 'Monthly mortgage, retirement to 65',
		kind: 'money',
	},
	{
		section: 'decisions',
		field: 'monthlyMortgage65To75',
		tab: 'property',
		label: 'Monthly mortgage, 65 to 75',
		kind: 'money',
	},
	{
		section: 'decisions',
		field: 'monthlyMortgageFrom75',
		tab: 'property',
		label: 'Monthly mortgage, 75 onwards',
		kind: 'money',
	},
	// --- Other assets (paid) ---------------------------------------------------
	{
		section: 'facts',
		field: 'currentLiquidAssets',
		tab: 'otherAssets',
		label: 'Current liquid assets',
		help: 'Cash and investments outside CPF and SRS. Your onboarding answer seeded this.',
		kind: 'money',
	},
	// --- Assumptions (paid overrides) ------------------------------------------
	{
		section: 'assumptions',
		field: 'annualInflationRate',
		tab: 'assumptions',
		label: 'Annual inflation',
		help: 'The rate at which your living costs increase over time.',
		kind: 'rate',
	},
	{
		section: 'assumptions',
		field: 'annualNominalYield',
		tab: 'assumptions',
		label: 'Annual investment yield (nominal)',
		help: 'Expected average return across your blended portfolio.',
		kind: 'rate',
	},
	{
		section: 'assumptions',
		field: 'annualBhsRise',
		tab: 'assumptions',
		label: 'Annual rise in the BHS',
		help: 'How much the Basic Healthcare Sum goes up each year, in dollars.',
		kind: 'money',
	},
	{
		section: 'decisions',
		field: 'annualWithdrawalRateFrom75',
		tab: 'assumptions',
		label: 'Withdrawal rate from 75',
		help: 'The perpetuity rate: from 75 you live off this share of your pot each year without touching principal.',
		kind: 'rate',
	},
	{
		section: 'decisions',
		field: 'safetyMargin',
		tab: 'assumptions',
		label: 'Safety margin',
		help: 'Applied once to the retirement target. 50% means aiming for 1.5× what the model says you need.',
		kind: 'rate',
	},
];

export function fieldsForTab(tab: TabKey): FieldDef[] {
	return FIELDS.filter((field) => field.tab === tab);
}

export function tabDef(tab: TabKey): TabDef {
	const def = TABS.find((t) => t.key === tab);
	if (!def) throw new Error(`Unknown tab ${tab}`);
	return def;
}

export function fieldValue(inputs: PlanInputs, def: FieldDef): number {
	return (inputs[def.section] as Record<string, number>)[def.field];
}

/** The seeded default, for "Default: 2.0%" captions and the reset chip. */
export function defaultValue(def: FieldDef): number {
	return (DEFAULT_PLAN_INPUTS[def.section] as Record<string, number>)[
		def.field
	];
}

/** The tab a user lands on next, for the "Next: Expenses →" step-through. */
export function nextTab(tab: TabKey): TabDef | null {
	const index = TABS.findIndex((t) => t.key === tab);
	return index >= 0 && index < TABS.length - 1 ? TABS[index + 1] : null;
}

export function isTouched(touched: TouchedFields, def: FieldDef): boolean {
	return touched[def.section]?.[def.field] !== undefined;
}

export function touchedAt(
	touched: TouchedFields,
	def: FieldDef,
): Date | undefined {
	return touched[def.section]?.[def.field];
}
