import { Box, Group, Stack, Text } from '@mantine/core';
import { useElementSize } from '@mantine/hooks';
import { useMemo, useState } from 'react';
import { formatMoney, formatMoneyCompact } from '#/lib/format';
import type { ScenarioLine } from '#/model/scenarios';

/**
 * The savings scenario graph (UX.md): projected liquid net worth by age for the
 * current savings rate and a band above and below it, each labelled with the
 * retirement age it achieves. Framed as effort, not abstraction — "if you saved
 * 20% more" — because that is the decision the user can actually take.
 *
 * Colours are the first three slots of the validated categorical palette
 * (all-pairs safe, dataviz skill). Identity is never colour-alone: each series
 * also carries its own dash pattern, a direct label at the right end of its
 * line, and a full sentence in the legend naming the retirement age it buys.
 *
 * The SVG is measured rather than scaled (`viewBox` tracks the container's real
 * pixel width) so label type stays at its designed size instead of shrinking
 * with the card.
 */

interface SeriesStyle {
	color: string;
	/** SVG dash pattern, or undefined for the solid current-rate line. */
	dash?: string;
	width: number;
}

const SERIES: Record<ScenarioLine['key'], SeriesStyle> = {
	current: { color: '#2a78d6', width: 2.5 },
	higher: { color: '#1baf7a', dash: '8 4', width: 2 },
	lower: { color: '#eb6834', dash: '2 4', width: 2 },
};

const INK = '#1b1c1c';
const INK_MUTED = '#727784';
const GRID = '#f0eded';

const HEIGHT = 300;
/** Room for the direct end-of-line labels once the card is wide enough. */
const LABEL_GUTTER = 96;

interface ScenarioGraphProps {
	scenarios: ScenarioLine[];
	bandPercent: number;
}

export function ScenarioGraph({ scenarios, bandPercent }: ScenarioGraphProps) {
	const { ref, width } = useElementSize();
	const [hoverAge, setHoverAge] = useState<number | null>(null);

	// Direct labels need horizontal room; below that the legend carries them.
	const compact = width > 0 && width < 560;

	const geometry = useMemo(() => {
		const margin = {
			top: 20,
			right: width > 0 && width < 560 ? 16 : LABEL_GUTTER,
			bottom: 34,
			left: 52,
		};
		const ages = scenarios[0]?.trajectory.map((p) => p.age) ?? [];
		const minAge = ages[0] ?? 0;
		const maxAge = ages[ages.length - 1] ?? 1;
		const maxNetWorth = Math.max(
			1,
			...scenarios.flatMap((s) => s.trajectory.map((p) => p.netWorth)),
		);
		const plotWidth = Math.max(1, width - margin.left - margin.right);

		const x = (age: number) =>
			margin.left + ((age - minAge) / Math.max(1, maxAge - minAge)) * plotWidth;
		const y = (netWorth: number) =>
			HEIGHT -
			margin.bottom -
			(netWorth / maxNetWorth) * (HEIGHT - margin.top - margin.bottom);

		const yTicks = [0, 0.5, 1].map((f) => f * maxNetWorth);
		const xTicks = ages.filter(
			(age) => (age - minAge) % 5 === 0 || age === maxAge,
		);
		return { minAge, maxAge, x, y, yTicks, xTicks, margin };
	}, [scenarios, width]);

	if (scenarios.length === 0 || scenarios[0].trajectory.length < 2) {
		return null;
	}
	const { minAge, maxAge, x, y, yTicks, xTicks, margin } = geometry;

	const seriesLabel: Record<ScenarioLine['key'], string> = {
		lower: `If you saved ${Math.round(bandPercent * 100)}% less`,
		current: `Saving ${formatMoney(scenarios.find((s) => s.key === 'current')?.monthlySavings ?? 0)}/mo`,
		higher: `If you saved ${Math.round(bandPercent * 100)}% more`,
	};

	function retirementText(series: ScenarioLine): string {
		return series.achievableRetirementAge !== null
			? `retire at ${series.achievableRetirementAge}`
			: `not by ${maxAge}`;
	}

	function onMove(event: React.MouseEvent<SVGSVGElement>) {
		const rect = event.currentTarget.getBoundingClientRect();
		const px = event.clientX - rect.left;
		const age = Math.round(
			minAge +
				((px - margin.left) / Math.max(1, width - margin.left - margin.right)) *
					(maxAge - minAge),
		);
		setHoverAge(age >= minAge && age <= maxAge ? age : null);
	}

	// Render order: band lines first so the current-savings line sits on top.
	const ordered = [...scenarios].sort((a) => (a.key === 'current' ? 1 : -1));
	const current = scenarios.find((s) => s.key === 'current');

	function path(series: ScenarioLine): string {
		return series.trajectory
			.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(p.age)},${y(p.netWorth)}`)
			.join(' ');
	}

	return (
		<Stack gap="sm">
			<Box ref={ref} pos="relative" w="100%">
				{width > 0 && (
					<svg
						viewBox={`0 0 ${width} ${HEIGHT}`}
						width="100%"
						height={HEIGHT}
						style={{ display: 'block', overflow: 'visible' }}
						role="img"
						aria-label="Projected net worth by age for three savings rates"
						onMouseMove={onMove}
						onMouseLeave={() => setHoverAge(null)}
					>
						<title>Projected net worth by age for three savings rates</title>
						<defs>
							{/* Signature motion 3: on first paint each line draws left to
							    right. A clip reveal rather than stroke-dashoffset, because
							    the band lines carry dash patterns of their own. */}
							<clipPath id="kf-chart-reveal">
								<rect
									className="kf-wipe"
									x={0}
									y={0}
									width={width}
									height={HEIGHT}
								/>
							</clipPath>
						</defs>

						{yTicks.map((tick) => (
							<g key={tick}>
								<line
									x1={margin.left}
									x2={width - margin.right}
									y1={y(tick)}
									y2={y(tick)}
									stroke={GRID}
									strokeWidth={1}
								/>
								<text
									x={margin.left - 10}
									y={y(tick) + 4}
									textAnchor="end"
									fontSize={11}
									fill={INK_MUTED}
								>
									{formatMoneyCompact(tick)}
								</text>
							</g>
						))}

						{xTicks.map((age) => (
							<text
								key={age}
								x={x(age)}
								y={HEIGHT - margin.bottom + 18}
								textAnchor="middle"
								fontSize={11}
								fill={INK_MUTED}
							>
								{age === minAge || age === maxAge ? `Age ${age}` : age}
							</text>
						))}

						<g clipPath="url(#kf-chart-reveal)">
							{/* The area under the current-rate line — the one trajectory
							    the user is actually on today. */}
							{current && (
								<path
									className="kf-line"
									d={`${path(current)} L${x(maxAge)},${y(0)} L${x(minAge)},${y(0)} Z`}
									fill={SERIES.current.color}
									fillOpacity={0.12}
								/>
							)}

							{ordered.map((series) => (
								<path
									key={series.key}
									className="kf-line"
									d={path(series)}
									fill="none"
									stroke={SERIES[series.key].color}
									strokeWidth={SERIES[series.key].width}
									strokeDasharray={SERIES[series.key].dash}
									strokeLinecap="round"
									strokeLinejoin="round"
								/>
							))}
						</g>

						{hoverAge !== null && (
							<line
								x1={x(hoverAge)}
								x2={x(hoverAge)}
								y1={margin.top}
								y2={HEIGHT - margin.bottom}
								stroke="#c1c6d4"
								strokeWidth={1}
								strokeDasharray="3 3"
							/>
						)}

						{/* Retirement-age markers: the headline the graph exists to deliver. */}
						{ordered.map((series) => {
							const age = series.achievableRetirementAge;
							const point =
								age === null
									? null
									: series.trajectory.find((p) => p.age === age);
							if (!point) return null;
							return (
								<circle
									key={`${series.key}-retire`}
									cx={x(point.age)}
									cy={y(point.netWorth)}
									r={4.5}
									fill={SERIES[series.key].color}
									stroke="#ffffff"
									strokeWidth={2}
								/>
							);
						})}

						{/* Direct labels at the right end of each line. */}
						{!compact &&
							ordered.map((series) => {
								const last = series.trajectory[series.trajectory.length - 1];
								return (
									<text
										key={`${series.key}-label`}
										x={x(last.age) + 8}
										y={y(last.netWorth) + 4}
										fontSize={11}
										fontWeight={600}
										fill={SERIES[series.key].color}
									>
										{retirementText(series)}
									</text>
								);
							})}

						{hoverAge !== null &&
							ordered.map((series) => {
								const point = series.trajectory.find((p) => p.age === hoverAge);
								if (!point) return null;
								return (
									<circle
										key={`${series.key}-hover`}
										cx={x(point.age)}
										cy={y(point.netWorth)}
										r={3.5}
										fill={SERIES[series.key].color}
										stroke="#ffffff"
										strokeWidth={2}
									/>
								);
							})}
					</svg>
				)}

				{hoverAge !== null && width > 0 && (
					<Box
						pos="absolute"
						top={8}
						left={x(hoverAge)}
						px={10}
						py={6}
						style={{
							transform:
								hoverAge > (minAge + maxAge) / 2
									? 'translateX(calc(-100% - 12px))'
									: 'translateX(12px)',
							background: '#ffffff',
							border: '1px solid var(--kf-hairline)',
							borderRadius: 8,
							boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
							pointerEvents: 'none',
							whiteSpace: 'nowrap',
						}}
					>
						<Text size="xs" fw={700} c={INK} mb={2}>
							Age {hoverAge}
						</Text>
						{scenarios.map((series) => {
							const point = series.trajectory.find((p) => p.age === hoverAge);
							if (!point) return null;
							return (
								<Group key={series.key} gap={6} wrap="nowrap">
									<LineSwatch style={SERIES[series.key]} />
									<Text className="kf-num" size="xs" c={INK}>
										{formatMoney(point.netWorth)}
									</Text>
								</Group>
							);
						})}
					</Box>
				)}
			</Box>

			{/* The legend is a sentence, not a colour key: it names the savings rate,
			    the dollar amount, and the retirement age that rate buys. */}
			<Stack gap={6}>
				{scenarios.map((series) => (
					<Group key={series.key} gap={8} wrap="nowrap" align="center">
						<LineSwatch style={SERIES[series.key]} />
						<Text size="sm" c="ink.7">
							{seriesLabel[series.key]}
							{series.key !== 'current' && (
								<Text component="span" className="kf-num" c="ink.6">
									{' '}
									({formatMoney(series.monthlySavings)}/mo)
								</Text>
							)}{' '}
							—{' '}
							<Text component="span" fw={600} c={INK}>
								{retirementText(series)}
							</Text>
						</Text>
					</Group>
				))}
			</Stack>
		</Stack>
	);
}

/** A short length of the actual line, dash pattern and all — not a dot. */
function LineSwatch({ style }: { style: SeriesStyle }) {
	return (
		<svg width={22} height={8} aria-hidden style={{ flexShrink: 0 }}>
			<title>Line style key</title>
			<line
				x1={0}
				y1={4}
				x2={22}
				y2={4}
				stroke={style.color}
				strokeWidth={style.width}
				strokeDasharray={style.dash}
				strokeLinecap="round"
			/>
		</svg>
	);
}
