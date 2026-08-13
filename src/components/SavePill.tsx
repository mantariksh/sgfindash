import { Group, Text } from '@mantine/core';
import { AlertCircle, Check, CloudUpload, Laptop } from 'lucide-react';
import { usePlan } from '#/plan/usePlan';

/**
 * Persistence status. DESIGN.md signature motion 10: saving is a gentle
 * opacity breathe, never a spinner and never a blocking state — the plan
 * recomputes on the client, so storage is only ever catching up behind it.
 *
 * Anonymous visitors get the device caveat in the pill itself: their work
 * survives a refresh but lives on this device only (UX.md flow 1.6).
 */

export function SavePill() {
	const { saveState, storage } = usePlan();

	if (saveState === 'error') {
		return (
			<Pill color="coral.8" bg="coral.0" icon={<AlertCircle size={13} />}>
				Not saved
			</Pill>
		);
	}

	if (saveState === 'saving') {
		return (
			<Pill color="ink.7" bg="ink.2" icon={<CloudUpload size={13} />} breathe>
				Saving
			</Pill>
		);
	}

	if (storage === 'local') {
		return (
			<Pill color="ink.7" bg="ink.2" icon={<Laptop size={13} />}>
				Saved to this device
			</Pill>
		);
	}

	return (
		<Pill color="emerald.8" bg="emerald.0" icon={<Check size={13} />}>
			Saved
		</Pill>
	);
}

function Pill({
	icon,
	children,
	color,
	bg,
	breathe = false,
}: {
	icon: React.ReactNode;
	children: React.ReactNode;
	color: string;
	bg: string;
	breathe?: boolean;
}) {
	return (
		<Group
			gap={5}
			wrap="nowrap"
			px={10}
			py={4}
			bg={bg}
			className={breathe ? 'kf-breathe' : undefined}
			style={{ borderRadius: 9999, flexShrink: 0 }}
		>
			<Text component="span" c={color} lh={0} style={{ display: 'flex' }}>
				{icon}
			</Text>
			<Text size="xs" c={color} fw={600} style={{ whiteSpace: 'nowrap' }}>
				{children}
			</Text>
		</Group>
	);
}
