import { Box, Group, Stack, Text } from '@mantine/core';
import { useMemo, useState } from 'react';
import { formatMoney, formatMoneyCompact } from '#/lib/format';
import type { ScenarioLine } from '#/model/scenarios';

/**
 * The savings scenario graph (UX.md): projected liquid net worth by age for
 * the current savings rate and a band above and below it, each labelled with
 * the retirement age it achieves. Age on x, one money axis on y, hover
 * crosshair with a per-age readout.
 *
 * Colors are the first three slots of the validated categorical palette
 * (all-pairs safe, dataviz skill); identity is never color-alone — the legend
 * names every series and carries its retirement age in plain text.
 */

const SERIES_COLORS: Record<ScenarioLine['key'], string> = {
	current: '#2a78d6', // blue, slot 1
	lower: '#eb6834', // orange, slot 2
	higher: '#1baf7a', // aqua, slot 3
};

const INK = '#343434';
const INK_MUTED = '#6e6e6e';
const GRID = '#e6e6e6';

const WIDTH = 720;
const HEIGHT = 300;
const MARGIN = { top: 16, right: 20, bottom: 32, left: 56 };

interface ScenarioGraphProps {
	scenarios: ScenarioLine[];
	bandPercent: number;
}

export function ScenarioGraph({ scenarios, bandPercent }: ScenarioGraphProps) {
	const [hoverAge, setHoverAge] = useState<number | null>(null);

	const geometry = useMemo(() => {
		const ages = scenarios[0]?.trajectory.map((p) => p.age) ?? [];
		const minAge = ages[0] ?? 0;
		const maxAge = ages[ages.length - 1] ?? 1;
		const maxNetWorth = Math.max(
			1,
			...scenarios.flatMap((s) => s.trajectory.map((p) => p.netWorth)),
		);

		const x = (age: number) =>
			MARGIN.left +
			((age - minAge) / Math.max(1, maxAge - minAge)) *
				(WIDTH - MARGIN.left - MARGIN.right);
		const y = (netWorth: number) =>
			HEIGHT -
			MARGIN.bottom -
			(netWorth / maxNetWorth) * (HEIGHT - MARGIN.top - MARGIN.bottom);

		const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * maxNetWorth);
		const xTicks = ages.filter(
			(age) => (age - minAge) % 5 === 0 || age === maxAge,
		);
		return { minAge, maxAge, x, y, yTicks, xTicks };
	}, [scenarios]);

	if (scenarios.length === 0 || scenarios[0].trajectory.length < 2) {
		return null;
	}
	const { minAge, maxAge, x, y, yTicks, xTicks } = geometry;

	function onMove(event: React.MouseEvent<SVGSVGElement>) {
		const rect = event.currentTarget.getBoundingClientRect();
		const px = ((event.clientX - rect.left) / rect.width) * WIDTH;
		const age = Math.round(
			minAge +
				((px - MARGIN.left) / (WIDTH - MARGIN.left - MARGIN.right)) *
					(maxAge - minAge),
		);
		setHoverAge(age >= minAge && age <= maxAge ? age : null);
	}

	const seriesLabel: Record<ScenarioLine['key'], string> = {
		lower: `Save ${Math.round(bandPercent * 100)}% less`,
		current: 'Current savings',
		higher: `Save ${Math.round(bandPercent * 100)}% more`,
	};

	// Render order: band lines first so the current-savings line sits on top.
	const ordered = [...scenarios].sort((a) => (a.key === 'current' ? 1 : -1));

	return (
		<Stack gap="xs">
			<Box pos="relative">
				<svg
					viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
					style={{ width: '100%', height: 'auto', display: 'block' }}
					role="img"
					aria-label="Projected net worth by age for three savings rates"
					onMouseMove={onMove}
					onMouseLeave={() => setHoverAge(null)}
				>
					{/* recessive horizontal grid + y labels */}
					{yTicks.map((tick) => (
						<g key={tick}>
							<line
								x1={MARGIN.left}
								x2={WIDTH - MARGIN.right}
								y1={y(tick)}
								y2={y(tick)}
								stroke={GRID}
								strokeWidth={1}
							/>
							<text
								x={MARGIN.left - 8}
								y={y(tick) + 4}
								textAnchor="end"
								fontSize={11}
								fill={INK_MUTED}
							>
								{formatMoneyCompact(tick)}
							</text>
						</g>
					))}
					{/* x labels */}
					{xTicks.map((age) => (
						<text
							key={age}
							x={x(age)}
							y={HEIGHT - MARGIN.bottom + 18}
							textAnchor="middle"
							fontSize={11}
							fill={INK_MUTED}
						>
							{age}
						</text>
					))}
					<text
						x={WIDTH - MARGIN.right}
						y={HEIGHT - 4}
						textAnchor="end"
						fontSize={11}
						fill={INK_MUTED}
					>
						Age
					</text>

					{/* hover crosshair */}
					{hoverAge !== null && (
						<line
							x1={x(hoverAge)}
							x2={x(hoverAge)}
							y1={MARGIN.top}
							y2={HEIGHT - MARGIN.bottom}
							stroke={INK_MUTED}
							strokeWidth={1}
							strokeDasharray="3 3"
						/>
					)}

					{/* series lines */}
					{ordered.map((series) => (
						<polyline
							key={series.key}
							points={series.trajectory
								.map((p) => `${x(p.age)},${y(p.netWorth)}`)
								.join(' ')}
							fill="none"
							stroke={SERIES_COLORS[series.key]}
							strokeWidth={2}
							strokeLinejoin="round"
						/>
					))}

					{/* retirement-age markers: dot + small age label, ringed for overlap */}
					{ordered.map((series) => {
						const age = series.achievableRetirementAge;
						if (age === null) return null;
						const point = series.trajectory.find((p) => p.age === age);
						if (!point) return null;
						return (
							<g key={`${series.key}-retire`}>
								<circle
									cx={x(point.age)}
									cy={y(point.netWorth)}
									r={5}
									fill={SERIES_COLORS[series.key]}
									stroke="#ffffff"
									strokeWidth={2}
								/>
								<text
									x={x(point.age)}
									y={y(point.netWorth) - 10}
									textAnchor="middle"
									fontSize={11}
									fontWeight={600}
									fill={INK}
								>
									{point.age}
								</text>
							</g>
						);
					})}

					{/* hover markers */}
					{hoverAge !== null &&
						ordered.map((series) => {
							const point = series.trajectory.find((p) => p.age === hoverAge);
							if (!point) return null;
							return (
								<circle
									key={`${series.key}-hover`}
									cx={x(point.age)}
									cy={y(point.netWorth)}
									r={4}
									fill={SERIES_COLORS[series.key]}
									stroke="#ffffff"
									strokeWidth={2}
								/>
							);
						})}
				</svg>

				{hoverAge !== null && (
					<Box
						pos="absolute"
						top={8}
						left={`${(x(hoverAge) / WIDTH) * 100}%`}
						px={8}
						py={4}
						style={{
							transform:
								hoverAge > (minAge + maxAge) / 2
									? 'translateX(calc(-100% - 12px))'
									: 'translateX(12px)',
							background: '#ffffff',
							border: `1px solid ${GRID}`,
							borderRadius: 4,
							pointerEvents: 'none',
							whiteSpace: 'nowrap',
						}}
					>
						<Text size="xs" fw={600} c={INK}>
							Age {hoverAge}
						</Text>
						{scenarios.map((series) => {
							const point = series.trajectory.find((p) => p.age === hoverAge);
							if (!point) return null;
							return (
								<Group key={series.key} gap={6} wrap="nowrap">
									<Box
										w={8}
										h={8}
										style={{
											borderRadius: '50%',
											background: SERIES_COLORS[series.key],
											flexShrink: 0,
										}}
									/>
									<Text size="xs" c={INK}>
										{seriesLabel[series.key]}: {formatMoney(point.netWorth)}
									</Text>
								</Group>
							);
						})}
					</Box>
				)}
			</Box>

			{/* Legend: names, savings amount, and the resulting retirement age in
			    plain text — the headline the graph exists to deliver. */}
			<Group gap="lg">
				{scenarios.map((series) => (
					<Group key={series.key} gap={6} wrap="nowrap">
						<Box
							w={10}
							h={10}
							style={{
								borderRadius: '50%',
								background: SERIES_COLORS[series.key],
								flexShrink: 0,
							}}
						/>
						<Text size="sm" c={INK}>
							{seriesLabel[series.key]} ({formatMoney(series.monthlySavings)}
							/mo) —{' '}
							<Text span fw={600}>
								{series.achievableRetirementAge !== null
									? `retire at ${series.achievableRetirementAge}`
									: `not by ${maxAge}`}
							</Text>
						</Text>
					</Group>
				))}
			</Group>
		</Stack>
	);
}
