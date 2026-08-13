import { SignUpButton } from '@clerk/tanstack-react-start';
import {
	Badge,
	Box,
	Button,
	Group,
	Modal,
	SegmentedControl,
	Stack,
	Text,
	Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { Check, LockOpen } from 'lucide-react';
import { useState } from 'react';
import { type TabKey, tabDef } from '#/plan/fields';
import { usePlan } from '#/plan/usePlan';

/**
 * UX.md flow 3 — subscribing. Price point: a Ya Kun kopi per month. Triggered
 * by tapping a locked tab or the completeness checklist, requires an account
 * but never a re-auth, and on success returns the user to *the tab they were
 * trying to open* rather than the dashboard.
 *
 * Payments are deliberately not implemented (README/CLAUDE.md): the CTA flips a
 * test-mode flag and charges nothing, which the modal says out loud rather than
 * implying a card was taken.
 */

const BENEFITS = [
	'SRS, Property and Other assets — your real numbers instead of our assumptions',
	'Override every model assumption',
	'Export to CSV and Google Sheets',
	'Your plan stays readable if you cancel',
];

interface SubscribeModalProps {
	/** The tab that triggered the paywall, or null when closed. */
	tab: TabKey | null;
	onClose: () => void;
	/** Called after a successful unlock, with the tab to return to. */
	onUnlocked: (tab: TabKey) => void;
}

export function SubscribeModal({
	tab,
	onClose,
	onUnlocked,
}: SubscribeModalProps) {
	const { isSignedIn, subscribe } = usePlan();
	const [cycle, setCycle] = useState('monthly');
	const [busy, setBusy] = useState(false);

	const tabLabel = tab ? tabDef(tab).label : '';

	async function unlock() {
		if (!tab) return;
		setBusy(true);
		try {
			await subscribe();
			onUnlocked(tab);
			notifications.show({
				message: `Unlocked. ${tabLabel} now uses your real numbers.`,
				color: 'green',
			});
		} catch (error) {
			console.error(error);
			notifications.show({
				message: 'Could not unlock. Please try again.',
				color: 'red',
			});
		} finally {
			setBusy(false);
		}
	}

	return (
		<Modal
			opened={tab !== null}
			onClose={onClose}
			size={420}
			padding="xl"
			overlayProps={{ backgroundOpacity: 0.4, blur: 4 }}
			withCloseButton
			title={
				tab && (
					<Badge
						size="sm"
						variant="light"
						leftSection={<LockOpen size={12} />}
						tt="none"
					>
						Unlocking: {tabLabel}
					</Badge>
				)
			}
		>
			<Stack gap="md">
				<Box ta="center">
					<Title order={1}>A kopi a month.</Title>
					<Text size="sm" c="ink.7" mt={4}>
						S$2.50 / month. Cancel any time.
					</Text>
				</Box>

				<Group justify="center" align="baseline" gap={4}>
					<Text className="kf-num" fz="2.5rem" fw={700} lh={1}>
						{cycle === 'monthly' ? 'S$2.50' : 'S$25'}
					</Text>
					<Text size="sm" c="ink.7">
						{cycle === 'monthly' ? '/month' : '/year'}
					</Text>
				</Group>

				<SegmentedControl
					fullWidth
					value={cycle}
					onChange={setCycle}
					data={[
						{ value: 'monthly', label: 'Monthly' },
						{ value: 'yearly', label: 'Yearly (S$25 — 2 mos free)' },
					]}
				/>

				<Stack gap={10}>
					{BENEFITS.map((benefit) => (
						<Group key={benefit} gap={10} wrap="nowrap" align="flex-start">
							<Box mt={2} style={{ flexShrink: 0, lineHeight: 0 }}>
								<Check size={16} color="var(--mantine-color-ocean-6)" />
							</Box>
							<Text size="sm" c="ink.8">
								{benefit}
							</Text>
						</Group>
					))}
				</Stack>

				{isSignedIn ? (
					<Stack gap={6}>
						<Button size="md" fullWidth loading={busy} onClick={unlock}>
							Unlock and go back to {tabLabel}
						</Button>
						<Text size="xs" c="ink.6" ta="center">
							You already have an account, so there is nothing else to sign in
							to. Billing is not live yet — this unlocks without a charge.
						</Text>
					</Stack>
				) : (
					<Stack gap={6}>
						<SignUpButton mode="modal">
							<Button size="md" fullWidth>
								Create a free account to unlock
							</Button>
						</SignUpButton>
						<Text size="xs" c="ink.6" ta="center">
							Unlocking needs an account so your plan follows you across
							devices. Billing is not live yet — there is nothing to pay.
						</Text>
					</Stack>
				)}

				<Button variant="subtle" color="gray" onClick={onClose}>
					Not now
				</Button>
			</Stack>
		</Modal>
	);
}
