import { Box, Group, Text } from '@mantine/core';
import { useEffect, useRef, useState } from 'react';
import { formatMoney, formatMoneyCents } from '#/lib/format';
import { usePlan } from '#/plan/usePlan';

/**
 * UX.md sticky strip: when the dashboard scrolls out of view the three core
 * numbers stay pinned to the top, and animate on change — editing a number in
 * a tab must visibly move the answer without scrolling.
 */

/** Tweens toward the target over ~300ms so edits visibly move the number. */
function useAnimatedNumber(target: number): number {
	const [display, setDisplay] = useState(target);
	// The tween starts from wherever the display currently sits; a ref keeps
	// the effect keyed on `target` alone so it restarts only when that moves.
	const displayRef = useRef(display);
	displayRef.current = display;
	const frameRef = useRef<number | null>(null);

	useEffect(() => {
		if (!Number.isFinite(target)) {
			setDisplay(target);
			return;
		}
		if (!Number.isFinite(displayRef.current)) {
			// Recovering from an invalid intermediate state — snap, don't tween.
			setDisplay(target);
			return;
		}
		const from = displayRef.current;
		if (from === target) return;
		const start = performance.now();
		const duration = 300;

		const step = (now: number) => {
			const t = Math.min(1, (now - start) / duration);
			const eased = 1 - (1 - t) ** 3;
			setDisplay(from + (target - from) * eased);
			if (t < 1) {
				frameRef.current = requestAnimationFrame(step);
			}
		};
		frameRef.current = requestAnimationFrame(step);
		return () => {
			if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
		};
	}, [target]);

	return display;
}

interface StickyStripProps {
	visible: boolean;
}

export function StickyStrip({ visible }: StickyStripProps) {
	const { inputs, results } = usePlan();

	const currentNetWorth =
		inputs.facts.currentLiquidAssets +
		inputs.facts.currentSaBalance +
		inputs.facts.currentMaBalance +
		inputs.facts.currentSrsBalance;
	const savingsGoal = results?.solve.monthlySavingsRequired ?? Number.NaN;

	const animatedNetWorth = useAnimatedNumber(currentNetWorth);
	const animatedGoal = useAnimatedNumber(savingsGoal);

	if (!visible) return null;

	return (
		<Box
			pos="fixed"
			top={0}
			left={0}
			right={0}
			py={8}
			px="md"
			style={{
				zIndex: 100,
				background: 'var(--mantine-color-body)',
				borderBottom: '1px solid var(--mantine-color-gray-3)',
			}}
		>
			<Group justify="center" gap="xl" wrap="nowrap">
				<Box ta="center">
					<Text size="xs" c="dimmed" lh={1}>
						Retire at
					</Text>
					<Text fw={700}>{inputs.decisions.retirementAge}</Text>
				</Box>
				<Box ta="center">
					<Text size="xs" c="dimmed" lh={1}>
						Savings goal /mo
					</Text>
					<Text fw={700}>
						{Number.isFinite(savingsGoal)
							? formatMoneyCents(animatedGoal)
							: '—'}
					</Text>
				</Box>
				<Box ta="center">
					<Text size="xs" c="dimmed" lh={1}>
						Net worth
					</Text>
					<Text fw={700}>{formatMoney(animatedNetWorth)}</Text>
				</Box>
			</Group>
		</Box>
	);
}
