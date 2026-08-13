import {
	Box,
	Button,
	Card,
	Group,
	SimpleGrid,
	Stack,
	Text,
} from '@mantine/core';
import { Check, Lock } from 'lucide-react';
import { useMemo } from 'react';
import { PlanField } from '#/components/PlanField';
import { formatMoney, formatPercent } from '#/lib/format';
import { fieldsForTab, type TabKey } from '#/plan/fields';
import { lockedTabCostYears } from '#/plan/sensitivity';
import { usePlan } from '#/plan/usePlan';

/**
 * The locked-tab surface (UX.md "Locked tabs still feed the model").
 *
 * Since everything is seeded, a free user's property and SRS figures aren't
 * blank — they're assumed, and they are already moving the answer on the
 * dashboard. So the panel shows the real assumed numbers behind a frost rather
 * than hiding them, names exactly which assumption is standing in for the
 * user's data, and quantifies what it is costing them.
 *
 * DESIGN.md signature motion 7: unlocking reveals rather than loads — the frost
 * blurs 8px → 0 and the assumed values become live inputs in place.
 */

const BENEFITS = [
	'Unlocks all restricted tabs',
	'CSV and Google Sheets export',
	'Keep your plan if you cancel',
];

interface LockedPanelProps {
	tab: TabKey;
	onSubscribe: () => void;
	/**
	 * Phones drop the frosted field grid: on a narrow screen it is four blurred
	 * rows with a card on top of them, which reads as broken rather than
	 * withheld. The pitch and the button carry the same meaning.
	 */
	compact?: boolean;
}

export function LockedPanel({
	tab,
	onSubscribe,
	compact = false,
}: LockedPanelProps) {
	const { inputs } = usePlan();
	const fields = fieldsForTab(tab);

	const costYears = useMemo(
		() => lockedTabCostYears(inputs, tab),
		[inputs, tab],
	);

	const pitch: Record<TabKey, string> = {
		income: '',
		expenses: '',
		cpf: '',
		srs: `We've assumed you hold ${formatMoney(inputs.facts.currentSrsBalance)} in SRS and top it up by ${formatMoney(inputs.decisions.annualSrsTopUp)} a year.`,
		property: `We've assumed ${formatMoney(inputs.decisions.monthlyMortgageRetirementTo65)} a month of mortgage until 65, then ${formatMoney(inputs.decisions.monthlyMortgage65To75)} to 75.`,
		otherAssets: `We've assumed the ${formatMoney(inputs.facts.currentLiquidAssets)} of liquid assets you picked during onboarding.`,
		assumptions: `Your plan runs on ${formatPercent(inputs.assumptions.annualInflationRate)} inflation, ${formatPercent(inputs.assumptions.annualNominalYield)} returns and a ${formatPercent(inputs.decisions.safetyMargin)} safety margin.`,
	};

	return (
		<Stack gap="md">
			{/* The pitch, in the user's own figures. */}
			<Group
				align="flex-start"
				wrap="nowrap"
				gap="md"
				p="md"
				bg="coral.0"
				style={{ borderRadius: 'var(--mantine-radius-md)' }}
			>
				<Box
					p={8}
					bg="coral.1"
					style={{ borderRadius: 'var(--mantine-radius-md)', flexShrink: 0 }}
				>
					<Lock size={18} color="var(--mantine-color-coral-8)" />
				</Box>
				<Box>
					<Text size="md" fw={600} c="ink.9" lh={1.4}>
						{pitch[tab]} Unlock to use your real numbers.
					</Text>
					{costYears !== null && (
						<Text size="sm" c="ink.7" mt={4}>
							This single assumption moves your retirement age by about{' '}
							{costYears} year{costYears === 1 ? '' : 's'}.
						</Text>
					)}
				</Box>
			</Group>

			{/* The overlay card is centred on the frosted grid, so that grid carries a
			    minimum height — otherwise a short tab lets the card spill over the
			    pitch above it. */}
			{compact ? (
				<Stack gap="xs">
					<Button
						fullWidth
						leftSection={<Lock size={16} />}
						onClick={onSubscribe}
					>
						Unlock for S$2.50 a month
					</Button>
					<Text size="xs" c="ink.7" ta="center">
						About a kopi. Cancel any time.
					</Text>
				</Stack>
			) : (
				<Box pos="relative" mih={300}>
					<Box className="kf-frosted" aria-hidden>
						<SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
							{fields.map((def) => (
								<PlanField
									key={`${def.section}.${def.field}`}
									def={def}
									disabled
									assumed
								/>
							))}
						</SimpleGrid>
					</Box>

					<Box
						pos="absolute"
						inset={0}
						style={{
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
							padding: 'var(--mantine-spacing-md)',
						}}
					>
						<Card
							maw={340}
							w="100%"
							p="lg"
							style={{ boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}
						>
							<Stack gap="xs" align="center">
								<Button
									fullWidth
									leftSection={<Lock size={16} />}
									onClick={onSubscribe}
								>
									Unlock for S$2.50 a month
								</Button>
								<Text size="xs" c="ink.7">
									About a kopi. Cancel any time.
								</Text>
								<Button
									variant="subtle"
									size="compact-sm"
									onClick={onSubscribe}
								>
									What else do I get?
								</Button>
								<Stack gap={6} mt="xs" w="100%">
									{BENEFITS.map((benefit) => (
										<Group key={benefit} gap={8} wrap="nowrap">
											<Check size={14} color="var(--mantine-color-emerald-7)" />
											<Text size="xs" c="ink.7">
												{benefit}
											</Text>
										</Group>
									))}
								</Stack>
							</Stack>
						</Card>
					</Box>
				</Box>
			)}
		</Stack>
	);
}
