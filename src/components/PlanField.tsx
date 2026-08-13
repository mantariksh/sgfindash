import { Badge, Box, Button, Group, NumberInput, Text } from '@mantine/core';
import { useRef } from 'react';
import { formatMoney, formatPercent } from '#/lib/format';
import { STALE_AFTER_DAYS } from '#/plan/completeness';
import { type FieldDef, isTouched, touchedAt } from '#/plan/fields';
import { usePlan } from '#/plan/usePlan';

/**
 * One input field. UX.md: every field is pre-seeded with a sensible default
 * rather than left empty, and defaults are visually distinguishable from
 * user-entered values — a neutral "Seeded" badge while the number is still
 * ours, replaced by a quiet "Edited <date>" caption once it is theirs.
 *
 * `touched` is the completeness signal (invariant 6), so this badge and the
 * completeness meter are reading exactly the same thing.
 */

interface PlanFieldProps {
	def: FieldDef;
	/** Locked tabs render their seeded values read-only, badged "Assumed". */
	disabled?: boolean;
	assumed?: boolean;
}

export function PlanField({
	def,
	disabled = false,
	assumed = false,
}: PlanFieldProps) {
	const { inputs, touched, patchField, confirmField } = usePlan();
	const inputRef = useRef<HTMLInputElement>(null);

	const value = (inputs[def.section] as Record<string, number>)[def.field];
	const seeded = !isTouched(touched, def);
	const editedAt = touchedAt(touched, def);
	const stale =
		editedAt !== undefined &&
		Date.now() - editedAt.getTime() > STALE_AFTER_DAYS * 24 * 60 * 60 * 1000;

	const label = (
		<Group gap={8} wrap="nowrap" justify="space-between" w="100%" mb={2}>
			<Text size="sm" fw={600} c="ink.9">
				{def.label}
			</Text>
			{assumed ? (
				<Badge size="xs" variant="light" color="coral" tt="none">
					Assumed
				</Badge>
			) : seeded ? (
				<Badge size="xs" variant="light" color="gray" tt="none">
					Seeded
				</Badge>
			) : (
				<Text size="xs" c="ink.6" style={{ whiteSpace: 'nowrap' }}>
					Edited{' '}
					{editedAt?.toLocaleDateString('en-SG', {
						day: 'numeric',
						month: 'short',
						year: 'numeric',
					})}
				</Text>
			)}
		</Group>
	);

	const common = {
		ref: inputRef,
		label,
		labelProps: { style: { width: '100%' } },
		description: def.help,
		// The help text explains the number you just typed, so it reads after the
		// field rather than between the label and the input (design/stitch 03).
		inputWrapperOrder: ['label', 'input', 'description', 'error'] as Array<
			'label' | 'input' | 'description' | 'error'
		>,
		disabled,
	};

	return (
		<Box>
			{def.kind === 'rate' ? (
				<NumberInput
					{...common}
					// Stored as a fraction, edited as a percentage.
					value={Math.round(value * 10000) / 100}
					onChange={(next) => {
						if (typeof next === 'number') {
							patchField(def.section, def.field, next / 100);
						}
					}}
					suffix="%"
					min={0}
					max={100}
					step={0.25}
					decimalScale={2}
				/>
			) : def.kind === 'age' ? (
				<NumberInput
					{...common}
					value={value}
					onChange={(next) => {
						if (typeof next === 'number') {
							patchField(def.section, def.field, Math.round(next));
						}
					}}
					min={def.min}
					max={def.max}
					step={1}
					allowDecimal={false}
				/>
			) : (
				<NumberInput
					{...common}
					value={value}
					onChange={(next) => {
						if (typeof next === 'number') {
							patchField(def.section, def.field, next);
						}
					}}
					prefix="S$"
					thousandSeparator=","
					min={0}
					step={100}
					decimalScale={2}
				/>
			)}

			{/*
			 * UX.md: stale inputs do not silently reduce the score. Instead a
			 * targeted confirm prompt — "still $8,500?" — where one tap resets
			 * recency. It slides down from beneath its field (signature motion 9).
			 */}
			{stale && !disabled && editedAt && (
				<Group
					className="kf-slide-down"
					justify="space-between"
					wrap="nowrap"
					mt={6}
					px="sm"
					py={6}
					bg="ocean.0"
					style={{ borderRadius: 'var(--mantine-radius-md)' }}
				>
					<Text size="xs" c="ink.8">
						Last updated{' '}
						{editedAt.toLocaleDateString('en-SG', {
							month: 'short',
							year: 'numeric',
						})}{' '}
						— still{' '}
						<Text component="span" className="kf-num" fw={600}>
							{def.kind === 'rate' ? formatPercent(value) : formatMoney(value)}
						</Text>
						?
					</Text>
					<Group gap={4} wrap="nowrap">
						<Button
							size="compact-xs"
							variant="subtle"
							onClick={() => confirmField(def.section, def.field)}
						>
							Yes, still right
						</Button>
						<Button
							size="compact-xs"
							variant="subtle"
							color="gray"
							onClick={() => inputRef.current?.focus()}
						>
							Update
						</Button>
					</Group>
				</Group>
			)}
		</Box>
	);
}
