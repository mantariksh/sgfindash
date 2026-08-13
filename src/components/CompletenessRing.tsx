import { Box, Text } from '@mantine/core';
import { useAnimatedNumber } from '#/lib/motion';

/**
 * The plan-completeness ring (UX.md dashboard). DESIGN.md signature motion 6:
 * the ring fills by animating `stroke-dashoffset` rather than jumping, and the
 * percentage counts with it.
 *
 * Deliberately *not* a confidence meter — a fully documented plan can still be
 * a plan to run out of money, so the label lives with the ring, never inside it.
 */

interface CompletenessRingProps {
	percent: number;
	size?: number;
	/** Ring thickness in the same units as `size`. */
	thickness?: number;
	/** Render the percentage inside the ring. */
	showLabel?: boolean;
	labelSize?: string;
}

export function CompletenessRing({
	percent,
	size = 120,
	thickness = 10,
	showLabel = true,
	labelSize = '1.25rem',
}: CompletenessRingProps) {
	const { value } = useAnimatedNumber(percent);
	const radius = 50 - thickness / 2;
	const circumference = 2 * Math.PI * radius;
	const offset = circumference * (1 - Math.min(100, Math.max(0, value)) / 100);

	return (
		<Box
			pos="relative"
			w={size}
			h={size}
			style={{ flexShrink: 0 }}
			role="img"
			aria-label={`Plan completeness ${Math.round(percent)} percent`}
		>
			<svg viewBox="0 0 100 100" width={size} height={size}>
				<title>{`${Math.round(percent)}% complete`}</title>
				<circle
					cx="50"
					cy="50"
					r={radius}
					fill="none"
					stroke="var(--mantine-color-ink-2)"
					strokeWidth={thickness}
				/>
				<circle
					className="kf-ring-value"
					cx="50"
					cy="50"
					r={radius}
					fill="none"
					stroke="var(--mantine-color-ocean-6)"
					strokeWidth={thickness}
					strokeLinecap="round"
					strokeDasharray={circumference}
					strokeDashoffset={offset}
					transform="rotate(-90 50 50)"
				/>
			</svg>
			{showLabel && (
				<Box
					pos="absolute"
					inset={0}
					style={{
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
					}}
				>
					<Text className="kf-num" fw={700} fz={labelSize} lh={1}>
						{Math.round(value)}%
					</Text>
				</Box>
			)}
		</Box>
	);
}
