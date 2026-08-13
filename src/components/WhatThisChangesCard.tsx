import { Box, Card, Group, Stack, Text } from '@mantine/core';
import { useRef } from 'react';
import { AnimatedFigure } from '#/components/AnimatedFigure';
import { formatMoney, formatMoneyCents } from '#/lib/format';
import { usePlan } from '#/plan/usePlan';

/**
 * The input tabs' right rail (design/stitch 03-tab-income).
 *
 * The sticky strip only shows the answer once the dashboard has scrolled away;
 * while the user is head-down in a form this card keeps the causal link in
 * view — what these fields have moved *since you opened this tab*, with the
 * figure you started from struck through beside the new one.
 *
 * Mount it keyed by tab so the baseline resets each time a tab is opened.
 */

export function WhatThisChangesCard() {
	const { results, scenarios, inputs } = usePlan();

	const achievable =
		scenarios?.find((series) => series.key === 'current')
			?.achievableRetirementAge ?? null;
	const goal = results?.solve.monthlySavingsRequired ?? Number.NaN;
	const target = results?.solve.targetNetWorth ?? Number.NaN;

	// The plan as it stood when this tab was opened. A ref, not state: it must
	// never re-render, only be read against the live figures.
	const baseline = useRef({ achievable, goal, target });

	const trajectory =
		scenarios?.find((series) => series.key === 'current')?.trajectory ?? [];

	return (
		<Card p="md">
			<Text size="xs" c="ink.7" tt="uppercase" fw={600} lts="0.02em" mb="md">
				What this changes
			</Text>

			<Stack gap="md">
				<Row
					label="Achievable retirement age"
					was={
						baseline.current.achievable !== achievable
							? (baseline.current.achievable?.toString() ?? 'not reached')
							: null
					}
				>
					{achievable === null ? (
						<Text fz="1.25rem" fw={700} lh={1.2} c="ink.7">
							Not reached
						</Text>
					) : (
						<AnimatedFigure
							fz="1.25rem"
							fw={700}
							lh={1.2}
							value={achievable}
							format={(value) => String(Math.round(value))}
						/>
					)}
				</Row>

				<Row
					label="Monthly savings goal"
					was={
						baseline.current.goal !== goal
							? formatMoneyCents(baseline.current.goal)
							: null
					}
				>
					<AnimatedFigure
						fz="1.25rem"
						fw={700}
						lh={1.2}
						showCaret
						value={goal}
						format={formatMoneyCents}
					/>
				</Row>

				<Row
					label={`Net worth needed at ${inputs.decisions.retirementAge}`}
					was={
						baseline.current.target !== target
							? formatMoney(baseline.current.target)
							: null
					}
				>
					<AnimatedFigure
						fz="1.25rem"
						fw={700}
						lh={1.2}
						value={target}
						format={formatMoney}
					/>
				</Row>

				{trajectory.length > 1 && <Sparkline trajectory={trajectory} />}
			</Stack>
		</Card>
	);
}

function Row({
	label,
	was,
	children,
}: {
	label: string;
	/** The figure this one replaced, struck through — or null if unchanged. */
	was: string | null;
	children: React.ReactNode;
}) {
	return (
		<Box>
			<Text size="xs" c="ink.7">
				{label}
			</Text>
			<Group gap={8} align="baseline" wrap="nowrap">
				{children}
				{was && (
					<Text className="kf-num" size="xs" c="ink.6" td="line-through">
						{was}
					</Text>
				)}
			</Group>
		</Box>
	);
}

/** The current-rate trajectory at thumbnail scale — shape only, no axes. */
function Sparkline({
	trajectory,
}: {
	trajectory: Array<{ age: number; netWorth: number }>;
}) {
	const width = 240;
	const height = 44;
	const max = Math.max(1, ...trajectory.map((p) => p.netWorth));
	const first = trajectory[0].age;
	const last = trajectory[trajectory.length - 1].age;
	const d = trajectory
		.map((p, i) => {
			const x = ((p.age - first) / Math.max(1, last - first)) * width;
			const y = height - (p.netWorth / max) * (height - 4) - 2;
			return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
		})
		.join(' ');

	return (
		<Box>
			<svg
				viewBox={`0 0 ${width} ${height}`}
				width="100%"
				height={height}
				style={{ display: 'block' }}
				aria-hidden
			>
				<title>Projected net worth trajectory</title>
				<path
					d={`${d} L${width},${height} L0,${height} Z`}
					fill="var(--mantine-color-ocean-6)"
					fillOpacity={0.1}
				/>
				<path
					className="kf-line"
					d={d}
					fill="none"
					stroke="var(--mantine-color-ocean-6)"
					strokeWidth={2}
					strokeLinecap="round"
					strokeLinejoin="round"
				/>
			</svg>
			<Text size="xs" c="ink.6">
				Projected net worth, age {first} to {last}
			</Text>
		</Box>
	);
}
