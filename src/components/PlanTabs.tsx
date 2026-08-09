import { SignUpButton } from '@clerk/tanstack-react-start';
import {
	Alert,
	Badge,
	Button,
	Group,
	NumberInput,
	SimpleGrid,
	Stack,
	Tabs,
	Text,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { Download, Lock } from 'lucide-react';
import { useState } from 'react';
import { formatMoney, formatPercent } from '#/lib/format';
import {
	type FieldDef,
	fieldsForTab,
	fieldValue,
	isTouched,
	TABS,
	type TabKey,
} from '#/plan/fields';
import { usePlan } from '#/plan/usePlan';

/**
 * UX.md input tabs: seven tabs, each field pre-seeded with a default that is
 * visually distinguishable from user-entered values. Gated tabs stay visible —
 * their seeded values are shown read-only with a pitch naming exactly which
 * assumption is standing in for the user's real number.
 */

interface PlanTabsProps {
	activeTab: TabKey;
	onTabChange: (tab: TabKey) => void;
}

export function PlanTabs({ activeTab, onTabChange }: PlanTabsProps) {
	const { touched, subscribed } = usePlan();

	return (
		<Tabs
			value={activeTab}
			onChange={(value) => value && onTabChange(value as TabKey)}
			keepMounted={false}
		>
			<Tabs.List style={{ flexWrap: 'nowrap', overflowX: 'auto' }}>
				{TABS.map((tab) => {
					const fields = fieldsForTab(tab.key);
					const done = fields.filter((def) => isTouched(touched, def)).length;
					const locked = !tab.free && !subscribed;
					return (
						<Tabs.Tab
							key={tab.key}
							value={tab.key}
							leftSection={locked ? <Lock size={14} /> : undefined}
							rightSection={
								<Badge
									size="xs"
									variant={done === fields.length ? 'filled' : 'light'}
									color={done === fields.length ? 'green' : 'gray'}
								>
									{done}/{fields.length}
								</Badge>
							}
						>
							{tab.label}
						</Tabs.Tab>
					);
				})}
			</Tabs.List>

			{TABS.map((tab) => {
				const locked = !tab.free && !subscribed;
				return (
					<Tabs.Panel key={tab.key} value={tab.key} pt="md">
						<Stack gap="md">
							<Text size="sm" c="dimmed">
								{tab.description}
							</Text>
							{locked && <LockedPitch tab={tab.key} />}
							<SimpleGrid cols={{ base: 1, sm: 2, md: 3 }}>
								{fieldsForTab(tab.key).map((def) => (
									<PlanFieldInput
										key={`${def.section}.${def.field}`}
										def={def}
										disabled={locked}
									/>
								))}
							</SimpleGrid>
							{tab.key === 'assumptions' && <ExportRow />}
						</Stack>
					</Tabs.Panel>
				);
			})}
		</Tabs>
	);
}

function PlanFieldInput({
	def,
	disabled,
}: {
	def: FieldDef;
	disabled: boolean;
}) {
	const { inputs, touched, patchField } = usePlan();
	const value = fieldValue(inputs, def);
	const seeded = !isTouched(touched, def);

	const common = {
		label: (
			<Group gap={6} wrap="nowrap">
				<span>{def.label}</span>
				{seeded && (
					<Badge size="xs" variant="light" color="gray">
						default
					</Badge>
				)}
			</Group>
		),
		description: def.help,
		disabled,
	};

	if (def.kind === 'rate') {
		// Stored as a fraction, edited as a percentage.
		return (
			<NumberInput
				{...common}
				value={Math.round(value * 10000) / 100}
				onChange={(next) => {
					if (typeof next === 'number') {
						patchField(def.section, def.field, next / 100);
					}
				}}
				suffix="%"
				min={0}
				max={100}
				step={0.25}
				decimalScale={2}
			/>
		);
	}

	if (def.kind === 'age') {
		return (
			<NumberInput
				{...common}
				value={value}
				onChange={(next) => {
					if (typeof next === 'number') {
						patchField(def.section, def.field, Math.round(next));
					}
				}}
				min={def.min}
				max={def.max}
				step={1}
				allowDecimal={false}
			/>
		);
	}

	return (
		<NumberInput
			{...common}
			value={value}
			onChange={(next) => {
				if (typeof next === 'number') {
					patchField(def.section, def.field, next);
				}
			}}
			prefix="$"
			thousandSeparator=","
			min={0}
			step={100}
			decimalScale={2}
		/>
	);
}

/**
 * The locked-tab pitch (UX.md): the seeded values already feed the model, so
 * say precisely which assumption is distorting the answer.
 */
function LockedPitch({ tab }: { tab: TabKey }) {
	const { inputs } = usePlan();

	const pitch: Record<TabKey, string> = {
		income: '',
		expenses: '',
		cpf: '',
		srs: `We've assumed you have ${formatMoney(inputs.facts.currentSrsBalance)} in SRS and top up ${formatMoney(inputs.decisions.annualSrsTopUp)} a year.`,
		property: `We've assumed a ${formatMoney(inputs.decisions.monthlyMortgageRetirementTo65)}/month mortgage until 75.`,
		otherAssets: `Your plan uses the rough balance from onboarding — ${formatMoney(inputs.facts.currentLiquidAssets)} in liquid assets.`,
		assumptions: `Your plan assumes ${formatPercent(inputs.assumptions.annualInflationRate)} inflation, ${formatPercent(inputs.assumptions.annualNominalYield)} returns and a ${formatPercent(inputs.decisions.safetyMargin)} safety margin.`,
	};

	return (
		<Alert color="yellow" variant="light" icon={<Lock size={16} />}>
			<Stack gap="xs">
				<Text size="sm">{pitch[tab]} Unlock to use your real numbers.</Text>
				<UnlockCta />
			</Stack>
		</Alert>
	);
}

/**
 * Test-mode subscription (payments are out of scope): requires a free account
 * (UX.md flow 3), then unlocks instantly. The user stays on the tab they were
 * trying to open.
 */
export function UnlockCta() {
	const { isSignedIn, subscribe } = usePlan();
	const [busy, setBusy] = useState(false);

	if (!isSignedIn) {
		return (
			<Group gap="xs">
				<SignUpButton mode="modal">
					<Button size="xs" variant="filled">
						Create a free account to unlock
					</Button>
				</SignUpButton>
				<Text size="xs" c="dimmed">
					A kopi a month once billing exists — free while we test.
				</Text>
			</Group>
		);
	}

	return (
		<Group gap="xs">
			<Button
				size="xs"
				loading={busy}
				onClick={async () => {
					setBusy(true);
					try {
						await subscribe();
						notifications.show({
							message: 'Unlocked. Your real numbers now drive the plan.',
							color: 'green',
						});
					} catch (error) {
						console.error(error);
						notifications.show({
							message: 'Could not unlock. Please try again.',
							color: 'red',
						});
					} finally {
						setBusy(false);
					}
				}}
			>
				Unlock (test mode — no payment)
			</Button>
		</Group>
	);
}

/** CSV export (paid tier). Inputs plus the headline solve, one row per line. */
function ExportRow() {
	const { inputs, touched, subscribed, results } = usePlan();

	function exportCsv() {
		const rows: string[][] = [
			['Section', 'Field', 'Value', 'Your number or seeded default'],
		];
		for (const tab of TABS) {
			for (const def of fieldsForTab(tab.key)) {
				rows.push([
					tab.label,
					def.label,
					String(fieldValue(inputs, def)),
					isTouched(touched, def) ? 'yours' : 'default',
				]);
			}
		}
		if (results) {
			rows.push([]);
			rows.push([
				'Results',
				'Savings needed per month',
				results.solve.monthlySavingsRequired.toFixed(2),
				'',
			]);
			rows.push([
				'Results',
				'Net worth needed at retirement',
				results.solve.targetNetWorth.toFixed(2),
				'',
			]);
			rows.push([
				'Results',
				'Net worth needed at 65',
				results.phases.from65To75.netWorthNeeded.toFixed(2),
				'',
			]);
			rows.push([
				'Results',
				'Net worth needed at 75',
				results.phases.from75.netWorthNeeded.toFixed(2),
				'',
			]);
			rows.push([
				'Results',
				'Monthly SRS withdrawal 65-75',
				results.srs.monthlyWithdrawal.toFixed(2),
				'',
			]);
		}
		const csv = rows
			.map((row) =>
				row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(','),
			)
			.join('\n');
		const url = URL.createObjectURL(
			new Blob([csv], { type: 'text/csv;charset=utf-8' }),
		);
		const link = document.createElement('a');
		link.href = url;
		link.download = 'retirement-plan.csv';
		link.click();
		URL.revokeObjectURL(url);
	}

	if (!subscribed) return null;

	return (
		<Group>
			<Button
				variant="light"
				leftSection={<Download size={16} />}
				onClick={exportCsv}
			>
				Export plan as CSV
			</Button>
		</Group>
	);
}
