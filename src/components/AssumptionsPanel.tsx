import {
	Accordion,
	Badge,
	Box,
	Button,
	Card,
	Grid,
	Group,
	NumberInput,
	Stack,
	Text,
	Title,
} from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import { notifications } from '@mantine/notifications';
import { Download, Info, Sheet } from 'lucide-react';
import { useMemo } from 'react';
import { formatMoney, formatPercent } from '#/lib/format';
import {
	defaultValue,
	type FieldDef,
	fieldsForTab,
	fieldValue,
	isTouched,
	TABS,
} from '#/plan/fields';
import {
	computeSensitivities,
	type SensitivityReadout,
} from '#/plan/sensitivity';
import { usePlan } from '#/plan/usePlan';

/**
 * The Assumptions tab (design/stitch 06-tab-assumptions) — the audit surface.
 *
 * UX.md: this tab exists as its own surface so the model isn't a black box. The
 * target audience builds spreadsheets; they won't trust numbers they can't
 * audit or override. So every assumption shows its default, whether it has been
 * overridden, a one-tap reset, and — the part a spreadsheet can't easily give
 * you — how much the answer actually moves when you change it.
 */

/**
 * Plain-language notes on what the model does, keyed to METHODOLOGY.md. These
 * are descriptions of the model as implemented, imperfections included, not
 * claims about how retirement planning ought to work.
 */
const METHODOLOGY_NOTES = [
	{
		value: 'target',
		title: 'Retirement target',
		body: 'Working backwards from age 75: your expenses net of the CPF LIFE payout are capitalised at the withdrawal rate to give the pot you need at 75, then discounted back through the 65–75 window (funded by CPF LIFE, SRS and a top-up draw) and the retirement-to-65 window (funded entirely from investments). The safety margin is applied once, at the end.',
	},
	{
		value: 'cpf',
		title: 'CPF projection',
		body: 'SA and MA are grown as a single pot at the same annual rate, with contributions and any cash top-up credited at the end of each year. The Basic Healthcare Sum rises by a flat dollar amount rather than a percentage, and MediSave is assumed to sit exactly at it by 65 — everything above it becomes the Retirement Account.',
	},
	{
		value: 'after75',
		title: 'After 75',
		body: 'The plan switches from drawing down capital to living off it: from 75 you take the withdrawal rate above as a perpetuity and never touch the principal. That is a deliberate simplification — it assumes the money must last forever rather than for a modelled lifespan.',
	},
	{
		value: 'units',
		title: 'Real versus nominal dollars',
		body: "Everything outside CPF is in today's dollars, using a real yield derived from the nominal yield and inflation. The CPF projection is nominal but its output is compared against real-dollar figures — a known imperfection carried over from the source spreadsheet rather than silently corrected.",
	},
];

interface AssumptionsPanelProps {
	/** The paid tier can override these; the free tier reads them. */
	locked: boolean;
}

export function AssumptionsPanel({ locked }: AssumptionsPanelProps) {
	const { inputs, touched, patchField, resetField } = usePlan();
	const defs = fieldsForTab('assumptions');

	// Re-solving the model twice per assumption is the expensive part; let the
	// keystrokes land first and let the readouts settle a beat later.
	const [settled] = useDebouncedValue(inputs, 250);
	const sensitivities = useMemo(
		() => computeSensitivities(settled, defs),
		[settled, defs],
	);

	return (
		<Stack gap="xl">
			<Card p={0}>
				{defs.map((def, index) => (
					<AssumptionRow
						key={`${def.section}.${def.field}`}
						def={def}
						locked={locked}
						first={index === 0}
						edited={isTouched(touched, def)}
						value={fieldValue(inputs, def)}
						sensitivity={sensitivities.get(`${def.section}.${def.field}`)}
						onChange={(next) => patchField(def.section, def.field, next)}
						onReset={() => resetField(def.section, def.field)}
					/>
				))}
			</Card>

			<Grid gap="md">
				<Grid.Col span={{ base: 12, md: 7 }}>
					<Card p="lg" h="100%">
						<Title order={2} mb="sm">
							Methodology summary
						</Title>
						<Accordion variant="separated" radius="md">
							{METHODOLOGY_NOTES.map((note) => (
								<Accordion.Item key={note.value} value={note.value}>
									<Accordion.Control>
										<Text size="sm" fw={600}>
											{note.title}
										</Text>
									</Accordion.Control>
									<Accordion.Panel>
										<Text size="sm" c="ink.7">
											{note.body}
										</Text>
									</Accordion.Panel>
								</Accordion.Item>
							))}
						</Accordion>
					</Card>
				</Grid.Col>

				<Grid.Col span={{ base: 12, md: 5 }}>
					<Card p="lg" bg="ink.1" h="100%">
						<Group gap={8} mb="xs">
							<Info size={16} color="var(--mantine-color-ink-7)" />
							<Text size="sm" fw={600}>
								Note on variance
							</Text>
						</Group>
						<Text size="sm" c="ink.7">
							This is a single deterministic projection, not a probability. It
							assumes one steady rate of return with no market variance, so the
							three lines on the dashboard imply more precision than the model
							has. Treat the sensitivity readouts above as the honest measure of
							how much any one number is load-bearing.
						</Text>
					</Card>
				</Grid.Col>
			</Grid>

			{!locked && <ExportRow />}
		</Stack>
	);
}

function AssumptionRow({
	def,
	locked,
	first,
	edited,
	value,
	sensitivity,
	onChange,
	onReset,
}: {
	def: FieldDef;
	locked: boolean;
	first: boolean;
	edited: boolean;
	value: number;
	sensitivity?: { up: SensitivityReadout; down: SensitivityReadout };
	onChange: (value: number) => void;
	onReset: () => void;
}) {
	const seeded = defaultValue(def);
	const overridden = value !== seeded;
	const format = def.kind === 'rate' ? formatPercent : formatMoney;

	return (
		<Grid
			gap="md"
			align="center"
			p="md"
			style={{
				borderTop: first ? undefined : '1px solid var(--kf-hairline)',
				margin: 0,
			}}
		>
			<Grid.Col span={{ base: 12, sm: 5 }}>
				<Text size="sm" fw={600}>
					{def.label}
				</Text>
				{def.help && (
					<Text size="xs" c="ink.7" mt={2}>
						{def.help}
					</Text>
				)}
			</Grid.Col>

			<Grid.Col span={{ base: 12, sm: 3 }}>
				<Group gap="xs" wrap="nowrap" justify="flex-end">
					<Badge
						size="xs"
						variant="light"
						tt="none"
						color={edited ? 'ocean' : 'gray'}
						style={{ flexShrink: 0 }}
					>
						{edited ? 'Edited' : 'Seeded'}
					</Badge>
					{def.kind === 'rate' ? (
						<NumberInput
							w={110}
							size="sm"
							disabled={locked}
							value={Math.round(value * 10000) / 100}
							onChange={(next) => {
								if (typeof next === 'number') onChange(next / 100);
							}}
							suffix="%"
							min={0}
							max={100}
							step={0.25}
							decimalScale={2}
							aria-label={def.label}
						/>
					) : (
						<NumberInput
							w={130}
							size="sm"
							disabled={locked}
							value={value}
							onChange={(next) => {
								if (typeof next === 'number') onChange(next);
							}}
							prefix="S$"
							thousandSeparator=","
							min={0}
							step={500}
							aria-label={def.label}
						/>
					)}
				</Group>
				<Group justify="flex-end" mt={4}>
					{overridden && !locked ? (
						<Button size="compact-xs" variant="subtle" onClick={onReset}>
							Reset to {format(seeded)}
						</Button>
					) : (
						<Text size="xs" c="ink.6">
							Default: {format(seeded)}
						</Text>
					)}
				</Group>
			</Grid.Col>

			<Grid.Col span={{ base: 12, sm: 4 }}>
				{sensitivity ? (
					<Stack gap={6}>
						<SensitivityBar readout={sensitivity.up} />
						<SensitivityBar readout={sensitivity.down} />
					</Stack>
				) : (
					<Text size="xs" c="ink.6">
						Minor impact
					</Text>
				)}
			</Grid.Col>
		</Grid>
	);
}

/**
 * A readout plus a bar showing how load-bearing the assumption is. The sentence
 * carries the whole meaning on its own — the bar is redundant encoding, never
 * the only signal.
 */
function SensitivityBar({ readout }: { readout: SensitivityReadout }) {
	const color =
		readout.direction === 'worse'
			? 'var(--mantine-color-coral-6)'
			: readout.direction === 'better'
				? 'var(--mantine-color-emerald-6)'
				: 'var(--mantine-color-ink-5)';

	return (
		<Box>
			<Text size="xs" c="ink.8" className="kf-num">
				{readout.label}
			</Text>
			<Box mt={3} h={3} bg="ink.2" style={{ borderRadius: 9999 }}>
				<Box
					h="100%"
					style={{
						width: `${Math.max(4, readout.magnitude * 100)}%`,
						background: color,
						borderRadius: 9999,
						transition: 'width var(--dur-slow) var(--ease-out)',
					}}
				/>
			</Box>
		</Box>
	);
}

/**
 * Export (paid tier). CSV downloads; the Sheets path is a clipboard copy of the
 * same table as TSV, which pastes straight into a spreadsheet — a real route
 * into Sheets rather than an integration that does not exist yet.
 */
function ExportRow() {
	const { inputs, touched, results } = usePlan();

	function buildRows(): string[][] {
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
		return rows;
	}

	function exportCsv() {
		const csv = buildRows()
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

	async function copyForSheets() {
		const tsv = buildRows()
			.map((row) => row.join('\t'))
			.join('\n');
		try {
			await navigator.clipboard.writeText(tsv);
			notifications.show({
				message: 'Copied. Paste into any Google Sheets cell.',
				color: 'green',
			});
		} catch (error) {
			console.error(error);
			notifications.show({
				message: 'Could not copy to the clipboard. Use the CSV export instead.',
				color: 'red',
			});
		}
	}

	return (
		<Group justify="flex-end">
			<Button
				variant="default"
				leftSection={<Sheet size={16} />}
				onClick={copyForSheets}
			>
				Copy for Google Sheets
			</Button>
			<Button
				variant="light"
				leftSection={<Download size={16} />}
				onClick={exportCsv}
			>
				Export to CSV
			</Button>
		</Group>
	);
}
