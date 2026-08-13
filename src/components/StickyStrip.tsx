import { Box, Container, Group, Text } from '@mantine/core';
import { AnimatedFigure } from '#/components/AnimatedFigure';
import { CompletenessRing } from '#/components/CompletenessRing';
import { formatMoney, formatMoneyCents } from '#/lib/format';
import { computeCompleteness } from '#/plan/completeness';
import { usePlan } from '#/plan/usePlan';
import { SavePill } from './SavePill';

/**
 * UX.md sticky strip: when the dashboard scrolls out of view the three core
 * numbers stay pinned to the top and animate on change.
 *
 * This is the core interaction of the product. Editing a number in a tab must
 * visibly move the answer without scrolling — the input→output feedback loop is
 * the reason someone uses this instead of reading a static article.
 *
 * DESIGN.md signature motion 4: the strip morphs in over `--dur-base` rather
 * than popping, and reverses the same animation on the way out, so it stays
 * mounted and toggles `data-visible`.
 */

interface StickyStripProps {
	visible: boolean;
}

export function StickyStrip({ visible }: StickyStripProps) {
	const { inputs, results, touched, subscribed } = usePlan();

	const currentNetWorth =
		inputs.facts.currentLiquidAssets +
		inputs.facts.currentSaBalance +
		inputs.facts.currentMaBalance +
		inputs.facts.currentSrsBalance;
	const savingsGoal = results?.solve.monthlySavingsRequired ?? Number.NaN;
	const completeness = computeCompleteness(inputs, touched, subscribed);

	return (
		<Box
			className="kf-strip"
			data-visible={visible}
			component="header"
			pos="fixed"
			top={0}
			left={0}
			right={0}
			h={64}
			style={{
				zIndex: 200,
				background: 'rgba(246, 243, 242, 0.85)',
				backdropFilter: 'blur(6px)',
				WebkitBackdropFilter: 'blur(6px)',
				borderBottom: '1px solid var(--kf-hairline)',
			}}
		>
			<Container size="lg" h="100%">
				<Group h="100%" justify="space-between" wrap="nowrap">
					<Group gap="lg" wrap="nowrap" className="kf-scroll-x">
						<Figure label="Retirement age">
							<AnimatedFigure
								fz="1.125rem"
								fw={700}
								lh={1.2}
								value={inputs.decisions.retirementAge}
								format={(value) => String(Math.round(value))}
							/>
						</Figure>
						<Divider />
						<Figure label="Monthly savings goal">
							<AnimatedFigure
								fz="1.125rem"
								fw={700}
								lh={1.2}
								showCaret
								value={savingsGoal}
								format={formatMoneyCents}
							/>
						</Figure>
						<Divider />
						<Figure label="Net worth">
							<AnimatedFigure
								fz="1.125rem"
								fw={700}
								lh={1.2}
								value={currentNetWorth}
								format={formatMoney}
							/>
						</Figure>
					</Group>

					<Group gap="md" wrap="nowrap" style={{ flexShrink: 0 }}>
						<Group gap={6} wrap="nowrap" visibleFrom="sm">
							<CompletenessRing
								percent={completeness.percent}
								size={26}
								thickness={12}
								showLabel={false}
							/>
							<Text size="xs" c="ink.7" className="kf-num">
								{completeness.percent}% complete
							</Text>
						</Group>
						<SavePill />
					</Group>
				</Group>
			</Container>
		</Box>
	);
}

function Figure({
	label,
	children,
}: {
	label: string;
	children: React.ReactNode;
}) {
	return (
		<Box style={{ flexShrink: 0 }}>
			<Text size="xs" c="ink.7" tt="uppercase" fw={600} lts="0.02em" lh={1.3}>
				{label}
			</Text>
			{children}
		</Box>
	);
}

function Divider() {
	return (
		<Box
			w={1}
			h={28}
			style={{ background: 'var(--kf-hairline)', flexShrink: 0 }}
			visibleFrom="sm"
		/>
	);
}
