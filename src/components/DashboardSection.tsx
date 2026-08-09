import {
	Accordion,
	Alert,
	Anchor,
	Badge,
	Button,
	Card,
	Group,
	NumberInput,
	Progress,
	SimpleGrid,
	Stack,
	Table,
	Text,
	Title,
} from '@mantine/core';
import { useMemo } from 'react';
import { formatMoney, formatMoneyCents, formatPercent } from '#/lib/format';
import { computeCompleteness } from '#/plan/completeness';
import type { TabKey } from '#/plan/fields';
import { usePlan } from '#/plan/usePlan';
import { ScenarioGraph } from './ScenarioGraph';

/**
 * UX.md dashboard: plan completeness with its "what's missing" checklist,
 * the three headline figures, and the savings scenario graph.
 */

interface DashboardSectionProps {
	onOpenTab: (tab: TabKey) => void;
	/**
	 * Attached to the headline-figures row: the sticky strip appears exactly
	 * while these numbers are scrolled out of view.
	 */
	headlineRef?: React.Ref<HTMLDivElement>;
}

export function DashboardSection({
	onOpenTab,
	headlineRef,
}: DashboardSectionProps) {
	const {
		inputs,
		touched,
		subscribed,
		results,
		scenarios,
		issues,
		patchField,
		confirmField,
	} = usePlan();

	const completeness = useMemo(
		() => computeCompleteness(inputs, touched, subscribed),
		[inputs, touched, subscribed],
	);

	const currentNetWorth =
		inputs.facts.currentLiquidAssets +
		inputs.facts.currentSaBalance +
		inputs.facts.currentMaBalance +
		inputs.facts.currentSrsBalance;
	const yearsToRetirement =
		inputs.decisions.retirementAge - inputs.facts.currentAge;

	return (
		<Stack gap="md">
			{completeness.percent < 30 && (
				<Alert color="blue" variant="light">
					Estimated from a typical Singaporean plan. Edit anything to
					personalise — every seeded value is marked until you replace it.
				</Alert>
			)}

			{issues.length > 0 && (
				<Alert color="red" title="Your plan can't be calculated yet">
					{issues.map((issue) => (
						<Text key={issue} size="sm">
							{issue}
						</Text>
					))}
				</Alert>
			)}

			{/* Headline figures */}
			<SimpleGrid ref={headlineRef} cols={{ base: 1, sm: 3 }}>
				<Card withBorder>
					<Text size="sm" c="dimmed">
						Current net worth
					</Text>
					<Text size="xl" fw={700}>
						{formatMoney(currentNetWorth)}
					</Text>
					<Text size="xs" c="dimmed">
						Liquid {formatMoney(inputs.facts.currentLiquidAssets)} · CPF{' '}
						{formatMoney(
							inputs.facts.currentSaBalance + inputs.facts.currentMaBalance,
						)}{' '}
						· SRS {formatMoney(inputs.facts.currentSrsBalance)}
					</Text>
				</Card>
				<Card withBorder>
					<Text size="sm" c="dimmed">
						Savings goal per month
					</Text>
					<Text size="xl" fw={700}>
						{results
							? formatMoneyCents(results.solve.monthlySavingsRequired)
							: '—'}
					</Text>
					<Text size="xs" c="dimmed">
						To retire at {inputs.decisions.retirementAge} with a{' '}
						{formatPercent(inputs.decisions.safetyMargin)} safety margin
					</Text>
				</Card>
				<Card withBorder>
					<Text size="sm" c="dimmed">
						Years to retirement
					</Text>
					<Text size="xl" fw={700}>
						{yearsToRetirement}
					</Text>
					<Text size="xs" c="dimmed">
						Target net worth{' '}
						{results ? formatMoney(results.solve.targetNetWorth) : '—'}
					</Text>
				</Card>
			</SimpleGrid>

			{/* Plan completeness */}
			<Card withBorder>
				<Group justify="space-between" align="baseline">
					<Title order={4}>Plan completeness</Title>
					<Text fw={700}>{completeness.percent}%</Text>
				</Group>
				<Progress value={completeness.percent} my="xs" />
				<Text size="xs" c="dimmed" mb="xs">
					{completeness.touchedFields} of {completeness.totalFields} inputs are
					your real numbers; the rest are seeded defaults. This measures how
					personalised the plan is — not whether it will succeed.
				</Text>

				{completeness.missing.length > 0 && (
					<Stack gap={4}>
						<Text size="sm" fw={600}>
							What's missing
						</Text>
						{completeness.missing.map(({ def, tab, locked }) => (
							<Group key={`${def.section}.${def.field}`} gap="xs">
								<Anchor
									size="sm"
									onClick={() => onOpenTab(def.tab)}
									underline="hover"
								>
									{def.label}
								</Anchor>
								<Text size="xs" c="dimmed">
									({tab.label})
								</Text>
								{locked && (
									<Badge size="xs" variant="light" color="gray">
										unlock to add
									</Badge>
								)}
							</Group>
						))}
					</Stack>
				)}

				{completeness.stale.length > 0 && (
					<Stack gap={4} mt="sm">
						<Text size="sm" fw={600}>
							Still correct?
						</Text>
						{completeness.stale.map(({ def, value, lastConfirmed }) => (
							<Group key={`${def.section}.${def.field}`} gap="xs">
								<Text size="sm">
									{def.label} last updated{' '}
									{lastConfirmed.toLocaleDateString('en-SG', {
										month: 'short',
										year: 'numeric',
									})}{' '}
									— still{' '}
									{def.kind === 'rate'
										? formatPercent(value)
										: formatMoney(value)}
									?
								</Text>
								<Button
									size="compact-xs"
									variant="light"
									onClick={() => confirmField(def.section, def.field)}
								>
									Yes, still right
								</Button>
								<Anchor size="xs" onClick={() => onOpenTab(def.tab)}>
									Update it
								</Anchor>
							</Group>
						))}
					</Stack>
				)}
			</Card>

			{/* Savings scenarios */}
			{scenarios && (
				<Card withBorder>
					<Group justify="space-between" align="flex-end" mb="xs">
						<Title order={4}>What your savings rate buys you</Title>
						<NumberInput
							label="Band"
							description="Compare saving this much more or less"
							value={Math.round(inputs.scenario.bandPercent * 100)}
							onChange={(value) => {
								if (typeof value === 'number') {
									patchField('scenario', 'bandPercent', value / 100);
								}
							}}
							suffix="%"
							min={5}
							max={50}
							step={5}
							w={140}
							size="xs"
						/>
					</Group>
					<ScenarioGraph
						scenarios={scenarios}
						bandPercent={inputs.scenario.bandPercent}
					/>
				</Card>
			)}

			{/* Numeric view of the same projection (§9.3) */}
			{results && (
				<Accordion variant="contained">
					<Accordion.Item value="table">
						<Accordion.Control>
							<Text size="sm" fw={600}>
								Projection table: net worth by age and savings rate
							</Text>
						</Accordion.Control>
						<Accordion.Panel>
							<Table.ScrollContainer minWidth={640}>
								<Table striped withTableBorder>
									<Table.Thead>
										<Table.Tr>
											<Table.Th>Age</Table.Th>
											{results.projectionTable.monthlySavingsColumns.map(
												(column) => (
													<Table.Th key={column} ta="right">
														{formatMoney(column)}/mo
													</Table.Th>
												),
											)}
										</Table.Tr>
									</Table.Thead>
									<Table.Tbody>
										{results.projectionTable.rows.map((row) => (
											<Table.Tr key={row.age}>
												<Table.Td>{row.age}</Table.Td>
												{row.netWorth.map((value, index) => (
													<Table.Td
														key={
															results.projectionTable.monthlySavingsColumns[
																index
															]
														}
														ta="right"
													>
														{formatMoney(Math.round(value))}
													</Table.Td>
												))}
											</Table.Tr>
										))}
									</Table.Tbody>
								</Table>
							</Table.ScrollContainer>
						</Accordion.Panel>
					</Accordion.Item>
				</Accordion>
			)}
		</Stack>
	);
}
