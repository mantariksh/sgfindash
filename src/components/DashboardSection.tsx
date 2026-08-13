import {
	Accordion,
	Alert,
	Anchor,
	Badge,
	Box,
	Button,
	Card,
	Collapse,
	Grid,
	Group,
	SimpleGrid,
	Slider,
	Stack,
	Table,
	Text,
	Title,
	UnstyledButton,
} from '@mantine/core';
import { useDisclosure, useMediaQuery } from '@mantine/hooks';
import { Check, ChevronDown, Circle, Lock } from 'lucide-react';
import { useMemo } from 'react';
import { AnimatedFigure } from '#/components/AnimatedFigure';
import { CompletenessRing } from '#/components/CompletenessRing';
import { formatMoney, formatMoneyCents, formatPercent } from '#/lib/format';
import { computeCompleteness } from '#/plan/completeness';
import { FIELDS, isTouched, type TabKey } from '#/plan/fields';
import { type PlanContextValue, usePlan } from '#/plan/usePlan';
import { ScenarioGraph } from './ScenarioGraph';

/**
 * UX.md dashboard: plan completeness with its "what's missing" checklist, the
 * three headline figures, and the savings scenario graph.
 *
 * On phones the whole thing reflows to one column and the checklist collapses
 * behind a count (design/stitch 08-mobile-dashboard) — the ring and the three
 * figures are what has to survive the narrow viewport.
 */

/** How many outstanding items the checklist shows before offering the rest. */
const VISIBLE_MISSING = 5;

interface DashboardSectionProps {
	onOpenTab: (tab: TabKey) => void;
	/** Opens the paywall on the tab that owns a locked checklist item. */
	onUnlock: (tab: TabKey) => void;
	/**
	 * Attached to the headline-figures row: the sticky strip appears exactly
	 * while these numbers are scrolled out of view.
	 */
	headlineRef?: React.Ref<HTMLDivElement>;
}

export function DashboardSection({
	onOpenTab,
	onUnlock,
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
		<Stack gap="xl">
			{issues.length > 0 && (
				<Alert color="red" title="Your plan can't be calculated yet">
					{issues.map((issue) => (
						<Text key={issue} size="sm">
							{issue}
						</Text>
					))}
				</Alert>
			)}

			<CompletenessCard
				completeness={completeness}
				onOpenTab={onOpenTab}
				onUnlock={onUnlock}
				onConfirm={confirmField}
			/>

			{/* Headline figures (UX.md): net worth, savings goal, years left. */}
			<SimpleGrid ref={headlineRef} cols={{ base: 1, sm: 3 }} spacing="md">
				<Card>
					<Text size="xs" c="ink.7" tt="uppercase" fw={600} lts="0.02em">
						Current net worth
					</Text>
					<AnimatedFigure
						display="block"
						mt={6}
						fz="1.75rem"
						fw={700}
						lh={1.15}
						value={currentNetWorth}
						format={formatMoney}
					/>
					<Text size="xs" c="ink.6" mt={4}>
						Liquid {formatMoney(inputs.facts.currentLiquidAssets)} · CPF{' '}
						{formatMoney(
							inputs.facts.currentSaBalance + inputs.facts.currentMaBalance,
						)}{' '}
						· SRS {formatMoney(inputs.facts.currentSrsBalance)}
					</Text>
				</Card>

				<Card>
					<Text size="xs" c="ink.7" tt="uppercase" fw={600} lts="0.02em">
						Per-month savings goal
					</Text>
					<AnimatedFigure
						display="block"
						mt={6}
						fz="1.75rem"
						fw={700}
						lh={1.15}
						showCaret
						value={results?.solve.monthlySavingsRequired ?? Number.NaN}
						format={formatMoneyCents}
					/>
					<Text size="xs" c="ink.6" mt={4}>
						You currently save {formatMoney(inputs.facts.currentMonthlySavings)}{' '}
						— aiming for a {formatPercent(inputs.decisions.safetyMargin)} safety
						margin
					</Text>
				</Card>

				<Card>
					<Text size="xs" c="ink.7" tt="uppercase" fw={600} lts="0.02em">
						Years to retirement
					</Text>
					<AnimatedFigure
						display="block"
						mt={6}
						fz="1.75rem"
						fw={700}
						lh={1.15}
						value={yearsToRetirement}
						format={(value) => String(Math.round(value))}
					/>
					<Text size="xs" c="ink.6" mt={4}>
						Retiring at {inputs.decisions.retirementAge} · target{' '}
						{results ? formatMoney(results.solve.targetNetWorth) : '—'}
					</Text>
				</Card>
			</SimpleGrid>

			{/* Savings scenarios — effort, not abstraction. */}
			{scenarios && (
				<Card p="lg">
					<Stack gap={2} mb="md">
						<Title order={2}>If you saved more, or less</Title>
						<Text size="sm" c="ink.7">
							Each line is a savings rate. The label is the age you could retire
							on it.
						</Text>
					</Stack>

					<ScenarioGraph
						scenarios={scenarios}
						bandPercent={inputs.scenario.bandPercent}
					/>

					{/* Band width is user-adjustable; ±20% is only the default. Direct
					    manipulation is never tweened — the lines track the pointer. */}
					<Box mt="lg" maw={480} mx="auto">
						<Text size="xs" c="ink.7" ta="center" mb={6}>
							Compare against saving ±{' '}
							{Math.round(inputs.scenario.bandPercent * 100)}%
						</Text>
						<Slider
							value={Math.round(inputs.scenario.bandPercent * 100)}
							onChange={(value) =>
								patchField('scenario', 'bandPercent', value / 100)
							}
							min={5}
							max={50}
							step={5}
							label={(value) => `± ${value}%`}
							marks={[
								{ value: 5, label: '±5%' },
								{ value: 20, label: '±20%' },
								{ value: 35, label: '±35%' },
								{ value: 50, label: '±50%' },
							]}
							aria-label="Savings comparison band width"
							mb="xl"
						/>
					</Box>
				</Card>
			)}

			{/* Numeric view of the same projection (§9.3) — the audience builds
			    spreadsheets, so the table behind the picture stays available. */}
			{results && (
				<Accordion variant="contained" radius="md">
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
														className="kf-num"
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

/**
 * Plan completeness. Deliberately *not* called confidence — a fully documented
 * plan can still be a plan to run out of money — so the copy under the ring
 * says what the number does and does not mean. Items behind locked tabs appear
 * as "unlock to add", never as penalties.
 */
function CompletenessCard({
	completeness,
	onOpenTab,
	onUnlock,
	onConfirm,
}: {
	completeness: ReturnType<typeof computeCompleteness>;
	onOpenTab: (tab: TabKey) => void;
	onUnlock: (tab: TabKey) => void;
	onConfirm: PlanContextValue['confirmField'];
}) {
	const { touched } = usePlan();
	const isMobile = useMediaQuery('(max-width: 48em)');
	const [opened, { toggle }] = useDisclosure(false);
	const [showAll, { toggle: toggleAll }] = useDisclosure(false);
	const showChecklist = !isMobile || opened;

	// UX.md: the checklist is the actionable part. Every untouched field at once
	// is a wall, not a next step — so it shows the next few and offers the rest.
	const visible = showAll
		? completeness.missing
		: completeness.missing.slice(0, VISIBLE_MISSING);
	const hidden = completeness.missing.length - visible.length;

	// A few satisfied items, so the checklist shows progress rather than only debt.
	const done = FIELDS.filter((def) => isTouched(touched, def)).slice(0, 3);

	return (
		<Card p="lg">
			<Grid gap="xl" align="center">
				<Grid.Col span={{ base: 12, md: 5 }}>
					<Group gap="lg" wrap="nowrap" align="center">
						<CompletenessRing percent={completeness.percent} size={104} />
						<Box>
							<Title order={2}>Plan completeness</Title>
							<Text size="xs" c="ink.7" mt={4}>
								How much of this plan is your real data rather than a seeded
								default. Not a probability that your plan succeeds.
							</Text>
						</Box>
					</Group>
				</Grid.Col>

				<Grid.Col span={{ base: 12, md: 7 }}>
					{isMobile ? (
						<UnstyledButton onClick={toggle} w="100%" mt="md">
							<Group justify="space-between">
								<Text size="sm" fw={600}>
									What's missing ({completeness.missing.length})
								</Text>
								<ChevronDown
									size={16}
									style={{
										transform: opened ? 'rotate(180deg)' : undefined,
										transition: 'transform var(--dur-fast) var(--ease-out)',
									}}
								/>
							</Group>
						</UnstyledButton>
					) : (
						<Text size="sm" fw={600} mb="xs">
							What's missing
						</Text>
					)}

					<Collapse expanded={showChecklist}>
						<Stack gap={2} mt={isMobile ? 'xs' : 0}>
							{visible.map(({ def, tab, locked }) => (
								<Group
									key={`${def.section}.${def.field}`}
									gap="xs"
									wrap="nowrap"
									justify="space-between"
									py={4}
								>
									<Group gap="xs" wrap="nowrap" style={{ minWidth: 0 }}>
										{locked ? (
											<Lock size={14} color="var(--mantine-color-ink-6)" />
										) : (
											<Circle size={14} color="var(--mantine-color-ink-5)" />
										)}
										<Anchor
											size="sm"
											c="ink.9"
											underline="hover"
											onClick={() =>
												locked ? onUnlock(def.tab) : onOpenTab(def.tab)
											}
											style={{
												overflow: 'hidden',
												textOverflow: 'ellipsis',
												whiteSpace: 'nowrap',
											}}
										>
											{def.label}
										</Anchor>
									</Group>
									{locked ? (
										<Anchor
											size="xs"
											fw={600}
											onClick={() => onUnlock(def.tab)}
											style={{ flexShrink: 0 }}
										>
											Unlock to add
										</Anchor>
									) : (
										<Badge
											size="xs"
											variant="light"
											color="gray"
											style={{ flexShrink: 0 }}
										>
											{tab.label}
										</Badge>
									)}
								</Group>
							))}

							{(hidden > 0 || showAll) && (
								<Anchor
									size="xs"
									fw={600}
									mt={4}
									onClick={toggleAll}
									style={{ alignSelf: 'flex-start' }}
								>
									{showAll ? 'Show fewer' : `Show ${hidden} more`}
								</Anchor>
							)}

							{done.map((def) => (
								<Group
									key={`done-${def.section}.${def.field}`}
									gap="xs"
									wrap="nowrap"
									py={4}
								>
									<Check size={14} color="var(--mantine-color-emerald-7)" />
									<Text size="sm" c="ink.6" td="line-through">
										{def.label}
									</Text>
								</Group>
							))}
						</Stack>
					</Collapse>

					{/* Stale inputs do not silently reduce the score — one tap resets
					    recency instead (UX.md). */}
					{completeness.stale.length > 0 && (
						<Stack gap={6} mt="md">
							{completeness.stale.slice(0, 3).map(({ def, value }) => (
								<Group
									key={`stale-${def.section}.${def.field}`}
									gap="xs"
									wrap="nowrap"
								>
									<Text size="xs" c="ink.7">
										{def.label} — still{' '}
										<Text component="span" className="kf-num">
											{def.kind === 'rate'
												? formatPercent(value)
												: formatMoney(value)}
										</Text>
										?
									</Text>
									<Button
										size="compact-xs"
										variant="light"
										onClick={() => onConfirm(def.section, def.field)}
									>
										Yes
									</Button>
									<Anchor size="xs" onClick={() => onOpenTab(def.tab)}>
										Update
									</Anchor>
								</Group>
							))}
						</Stack>
					)}
				</Grid.Col>
			</Grid>
		</Card>
	);
}
