import { Anchor, Box, Card, Group, Stack, Text } from '@mantine/core';
import { AlertTriangle, CheckCircle2, ExternalLink } from 'lucide-react';
import { useMemo } from 'react';
import { AnimatedFigure } from '#/components/AnimatedFigure';
import { formatMoney } from '#/lib/format';
import {
	CPF_PARAMETERS_YEAR,
	contributionInterestSplit,
	crossCheckCpfLife,
} from '#/model/cpfLife';
import { usePlan } from '#/plan/usePlan';

const CPF_LIFE_ESTIMATOR =
	'https://www.cpf.gov.sg/member/tools-and-services/calculators/cpf-life-estimator';

/**
 * The CPF tab's right rail — the most Singapore-specific surface in the app.
 *
 * METHODOLOGY.md §2.4: the CPF LIFE payout is read off the official estimator
 * by hand and is *not derived* by the model. §4's whole purpose is to be a
 * sanity check on it — "check that the required CPF savings for this payout is
 * less than the RA balance at 65". This card is that check, made visible: the
 * projected Retirement Account, what built it, and whether the payout the user
 * typed in looks consistent with it.
 *
 * Nothing here feeds `solvePlan`. Deriving the payout properly is ROADMAP M4.
 */

export function CpfProjectionCard() {
	const { inputs, results } = usePlan();

	const split = useMemo(() => {
		if (!results) return null;
		const annualContribution =
			inputs.facts.monthlySaContribution * 12 +
			inputs.facts.monthlyMaContribution * 12 +
			inputs.decisions.annualCpfTopUp;
		return contributionInterestSplit(
			results.cpf.annualBalances,
			annualContribution,
		);
	}, [results, inputs]);

	if (!results || !split) return null;

	const ra = results.cpf.raBalanceAt65;
	const check = crossCheckCpfLife(ra, inputs.lookups.monthlyCpfPayoutFrom65);

	// Interest can outweigh contributions over a long horizon; both shares are
	// taken from the same projection so the bar always sums to the whole.
	const grown = Math.max(1, split.closing - split.opening);
	const contributionShare = Math.max(
		0,
		Math.min(1, split.contributions / grown),
	);

	return (
		<Card p="md">
			<Text size="xs" c="ink.7" tt="uppercase" fw={600} lts="0.02em">
				Your Retirement Account at {inputs.decisions.srsFirstWithdrawalAge}
			</Text>
			<AnimatedFigure
				display="block"
				mt={4}
				fz="1.75rem"
				fw={700}
				lh={1.15}
				value={ra}
				format={formatMoney}
			/>
			<Text size="xs" c="ink.6" mt={2}>
				SA + MA of {formatMoney(results.cpf.balanceAt65)} less the projected
				Basic Healthcare Sum of {formatMoney(results.cpf.bhsAt65)}
			</Text>

			{/* What built the balance: paid in versus credited as interest. */}
			<Box mt="md">
				<Group
					gap={0}
					h={10}
					wrap="nowrap"
					style={{ borderRadius: 9999, overflow: 'hidden' }}
				>
					<Box
						h="100%"
						bg="ocean.7"
						style={{ width: `${contributionShare * 100}%` }}
					/>
					<Box h="100%" bg="emerald.5" style={{ flex: 1 }} />
				</Group>
				<Group justify="space-between" mt={6}>
					<Group gap={6} wrap="nowrap">
						<Box w={8} h={8} bg="ocean.7" style={{ borderRadius: 2 }} />
						<Text size="xs" c="ink.7">
							Paid in {formatMoney(split.contributions)}
						</Text>
					</Group>
					<Group gap={6} wrap="nowrap">
						<Box w={8} h={8} bg="emerald.5" style={{ borderRadius: 2 }} />
						<Text size="xs" c="ink.7">
							Interest {formatMoney(split.interest)}
						</Text>
					</Group>
				</Group>
			</Box>

			<CrossCheckCallout
				status={check.status}
				implied={check.impliedMonthlyPayout}
				ersAt65={check.ersAt65}
				entered={inputs.lookups.monthlyCpfPayoutFrom65}
			/>

			<Stack gap={4} mt="md">
				<Anchor
					href={CPF_LIFE_ESTIMATOR}
					target="_blank"
					rel="noreferrer"
					size="xs"
				>
					<Group gap={4} wrap="nowrap" component="span">
						Open the CPF LIFE estimator
						<ExternalLink size={12} />
					</Group>
				</Anchor>
				<Text size="xs" c="ink.6">
					CPF parameters last checked for {CPF_PARAMETERS_YEAR}. The payout is a
					figure you enter, never one the model derives.
				</Text>
			</Stack>
		</Card>
	);
}

function CrossCheckCallout({
	status,
	implied,
	ersAt65,
	entered,
}: {
	status: ReturnType<typeof crossCheckCpfLife>['status'];
	implied: number | null;
	ersAt65: number;
	entered: number;
}) {
	const tone =
		status === 'consistent'
			? { bg: 'emerald.0', color: 'emerald.8' }
			: { bg: 'coral.0', color: 'coral.8' };

	const message =
		status === 'consistent'
			? `Consistent with a CPF LIFE payout of about ${formatMoney(implied ?? entered)}/month.`
			: status === 'payout-high'
				? `This balance looks closer to ${formatMoney(implied ?? 0)}/month — the ${formatMoney(entered)} you entered may be optimistic.`
				: status === 'payout-low'
					? `This balance could support about ${formatMoney(implied ?? 0)}/month, more than the ${formatMoney(entered)} you entered.`
					: status === 'above-ers'
						? `This is above the Enhanced Retirement Sum (about ${formatMoney(ersAt65)} at 65), which caps CPF LIFE. The excess earns interest but does not raise the payout — METHODOLOGY.md flags this as a known imperfection.`
						: 'This is below the Basic Retirement Sum, so the published payout table does not cover it. Check the estimator directly.';

	return (
		<Group
			align="flex-start"
			wrap="nowrap"
			gap={8}
			mt="md"
			p="sm"
			bg={tone.bg}
			style={{ borderRadius: 'var(--mantine-radius-md)' }}
		>
			<Box mt={1} style={{ flexShrink: 0, lineHeight: 0 }}>
				{status === 'consistent' ? (
					<CheckCircle2 size={15} color="var(--mantine-color-emerald-8)" />
				) : (
					<AlertTriangle size={15} color="var(--mantine-color-coral-8)" />
				)}
			</Box>
			<Text size="xs" c={tone.color} lh={1.5}>
				{message}
			</Text>
		</Group>
	);
}
