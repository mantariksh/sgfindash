import {
	ActionIcon,
	Box,
	Button,
	Card,
	Group,
	NumberInput,
	Select,
	Stack,
	Text,
	Title,
} from '@mantine/core';
import { ArrowRight, Check, Pencil } from 'lucide-react';
import { useState } from 'react';
import type { OnboardingAnswers } from '#/plan/usePlan';

/**
 * UX.md onboarding: land directly on three questions, no new-vs-existing fork,
 * then straight to the main page. The bank balance is a dropdown, not a number
 * input — it signals "rough is fine" and feels less invasive.
 *
 * DESIGN.md signature motion 8: the questions arrive one at a time and each
 * answered question contracts into a compact summary row as the next enters —
 * one continuous vertical flow, never a page swap.
 */

const BALANCE_OPTIONS = [
	{ value: '5000', label: 'Under S$10,000' },
	{ value: '30000', label: 'S$10,000 – S$50,000' },
	{ value: '75000', label: 'S$50,000 – S$100,000' },
	{ value: '175000', label: 'S$100,000 – S$250,000' },
	{ value: '375000', label: 'S$250,000 – S$500,000' },
	{ value: '750000', label: 'S$500,000 – S$1,000,000' },
	{ value: '1500000', label: 'More than S$1,000,000' },
];

type Step = 0 | 1 | 2;

interface OnboardingScreenProps {
	onComplete: (answers: OnboardingAnswers) => void;
}

export function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
	const [step, setStep] = useState<Step>(0);
	/** Highest step reached — answered questions stay collapsed behind the cursor. */
	const [reached, setReached] = useState<Step>(0);
	const [currentAge, setCurrentAge] = useState<string | number>(32);
	const [retirementAge, setRetirementAge] = useState<string | number>(62);
	const [balance, setBalance] = useState<string | null>(null);

	const age = typeof currentAge === 'number' ? currentAge : Number.NaN;
	const retireAt =
		typeof retirementAge === 'number' ? retirementAge : Number.NaN;
	const retirementBeforeNow =
		Number.isFinite(age) && Number.isFinite(retireAt) && retireAt < age;

	const complete =
		reached === 2 &&
		Number.isFinite(age) &&
		Number.isFinite(retireAt) &&
		!retirementBeforeNow &&
		balance !== null;

	function advance(to: Step) {
		setStep(to);
		setReached((r) => (to > r ? to : r));
	}

	const balanceLabel =
		BALANCE_OPTIONS.find((option) => option.value === balance)?.label ?? '';

	return (
		<Box maw={520} mx="auto" py={{ base: 40, sm: 72 }}>
			<Stack gap={4} align="center" mb="xl">
				<Title order={1} ta="center">
					When can you retire?
				</Title>
				<Text c="ink.7" size="sm" ta="center">
					Three questions. About twenty seconds. No account needed.
				</Text>
			</Stack>

			<Stack gap="sm">
				<Question
					index={0}
					step={step}
					reached={reached}
					label="Current age"
					summary={String(age)}
					onEdit={() => setStep(0)}
				>
					<NumberInput
						data-autofocus
						label="How old are you?"
						value={currentAge}
						onChange={setCurrentAge}
						onKeyDown={(event) => {
							if (event.key === 'Enter' && Number.isFinite(age)) advance(1);
						}}
						min={18}
						max={64}
						step={1}
						allowDecimal={false}
					/>
					<Group justify="flex-end" mt="sm">
						<Button
							size="sm"
							disabled={!Number.isFinite(age)}
							onClick={() => advance(1)}
							rightSection={<ArrowRight size={16} />}
						>
							Continue
						</Button>
					</Group>
				</Question>

				<Question
					index={1}
					step={step}
					reached={reached}
					label="Target retirement age"
					summary={String(retireAt)}
					onEdit={() => setStep(1)}
				>
					<NumberInput
						label="When would you like to retire?"
						description="A wish, not a commitment — the plan works backwards from it."
						value={retirementAge}
						onChange={setRetirementAge}
						onKeyDown={(event) => {
							if (
								event.key === 'Enter' &&
								Number.isFinite(retireAt) &&
								!retirementBeforeNow
							) {
								advance(2);
							}
						}}
						min={18}
						max={65}
						step={1}
						allowDecimal={false}
						error={
							retirementBeforeNow
								? 'Must not be before your current age'
								: undefined
						}
					/>
					<Group justify="flex-end" mt="sm">
						<Button
							size="sm"
							disabled={!Number.isFinite(retireAt) || retirementBeforeNow}
							onClick={() => advance(2)}
							rightSection={<ArrowRight size={16} />}
						>
							Continue
						</Button>
					</Group>
				</Question>

				<Question
					index={2}
					step={step}
					reached={reached}
					label="Savings and investments"
					summary={balanceLabel}
					onEdit={() => setStep(2)}
				>
					<Select
						label="Roughly how much do you have saved?"
						description="A rough range is plenty. You can refine everything later."
						placeholder="Pick a range"
						data={BALANCE_OPTIONS}
						value={balance}
						onChange={setBalance}
						allowDeselect={false}
					/>
				</Question>
			</Stack>

			<Stack gap="xs" align="center" mt="xl">
				<Button
					size="md"
					disabled={!complete}
					rightSection={<ArrowRight size={18} />}
					onClick={() =>
						onComplete({
							currentAge: age,
							retirementAge: retireAt,
							liquidAssets: Number(balance),
						})
					}
				>
					See my plan
				</Button>
				<Text size="xs" c="ink.6" ta="center">
					Your answers stay on this device until you create an account.
				</Text>
			</Stack>
		</Box>
	);
}

/**
 * One question: expanded while it is the cursor, a compact summary row with a
 * pencil once it has been answered, and absent until it is reached.
 */
function Question({
	index,
	step,
	reached,
	label,
	summary,
	onEdit,
	children,
}: {
	index: Step;
	step: Step;
	reached: Step;
	label: string;
	summary: string;
	onEdit: () => void;
	children: React.ReactNode;
}) {
	if (index > reached) return null;

	if (index !== step) {
		return (
			<Card className="kf-rise" py="xs" px="md" bg="ink.1" withBorder={false}>
				<Group justify="space-between" wrap="nowrap">
					<Group gap="xs" wrap="nowrap">
						<Check size={16} color="var(--mantine-color-emerald-7)" />
						<Text size="sm" c="ink.7">
							{label}
						</Text>
					</Group>
					<Group gap={4} wrap="nowrap">
						<Text className="kf-num" size="sm" fw={600}>
							{summary}
						</Text>
						<ActionIcon
							variant="subtle"
							color="gray"
							size="sm"
							onClick={onEdit}
							aria-label={`Change ${label.toLowerCase()}`}
						>
							<Pencil size={14} />
						</ActionIcon>
					</Group>
				</Group>
			</Card>
		);
	}

	return <Card className="kf-rise">{children}</Card>;
}
