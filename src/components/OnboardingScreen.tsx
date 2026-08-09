import {
	Button,
	Card,
	Center,
	NumberInput,
	Select,
	Stack,
	Text,
	Title,
} from '@mantine/core';
import { useState } from 'react';
import type { OnboardingAnswers } from '#/plan/usePlan';

/**
 * UX.md onboarding: land directly on three questions, no new-vs-existing fork,
 * then straight to the main page. The bank balance is a dropdown, not a number
 * input — it signals "rough is fine" and feels less invasive.
 */

const BALANCE_OPTIONS = [
	{ value: '5000', label: 'Under $10k' },
	{ value: '30000', label: '$10k – $50k' },
	{ value: '75000', label: '$50k – $100k' },
	{ value: '175000', label: '$100k – $250k' },
	{ value: '375000', label: '$250k – $500k' },
	{ value: '750000', label: '$500k – $1m' },
	{ value: '1500000', label: 'Over $1m' },
];

interface OnboardingScreenProps {
	onComplete: (answers: OnboardingAnswers) => void;
}

export function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
	const [currentAge, setCurrentAge] = useState<string | number>(32);
	const [retirementAge, setRetirementAge] = useState<string | number>(60);
	const [balance, setBalance] = useState<string | null>('75000');

	const age = typeof currentAge === 'number' ? currentAge : Number.NaN;
	const retireAt =
		typeof retirementAge === 'number' ? retirementAge : Number.NaN;
	const valid =
		Number.isFinite(age) &&
		Number.isFinite(retireAt) &&
		retireAt >= age &&
		balance !== null;

	return (
		<Center py={80}>
			<Card withBorder maw={420} w="100%" p="lg">
				<Stack gap="md">
					<Title order={2}>When can you retire?</Title>
					<Text c="dimmed" size="sm">
						Three quick questions — rough answers are fine, and everything can
						be changed later.
					</Text>
					<NumberInput
						label="How old are you?"
						value={currentAge}
						onChange={setCurrentAge}
						min={18}
						max={64}
						step={1}
						allowDecimal={false}
					/>
					<NumberInput
						label="When would you like to retire?"
						description="Your target retirement age"
						value={retirementAge}
						onChange={setRetirementAge}
						min={18}
						max={65}
						step={1}
						allowDecimal={false}
						error={
							Number.isFinite(age) &&
							Number.isFinite(retireAt) &&
							retireAt < age
								? 'Must not be before your current age'
								: undefined
						}
					/>
					<Select
						label="Roughly how much do you have in savings and investments?"
						description="Outside CPF — a ballpark is all we need"
						data={BALANCE_OPTIONS}
						value={balance}
						onChange={setBalance}
					/>
					<Button
						disabled={!valid}
						onClick={() =>
							onComplete({
								currentAge: age,
								retirementAge: retireAt,
								liquidAssets: Number(balance),
							})
						}
					>
						Show my plan
					</Button>
				</Stack>
			</Card>
		</Center>
	);
}
