import { Text } from '@mantine/core';
import { ExclamationMarkIcon } from '@phosphor-icons/react';
import type { AnyFieldApi } from '@tanstack/react-form';

export function FieldInfo({ field }: { field: AnyFieldApi }) {
	return (
		<>
			{field.state.meta.isTouched && !field.state.meta.isValid ? (
				<Text
					c="red.9"
					fw="lighter"
					style={{ display: 'flex', alignItems: 'center', gap: 4 }}
				>
					<span
						style={{
							display: 'inline-flex',
							alignItems: 'center',
							justifyContent: 'center',
							flexShrink: 0,
							width: 16,
							height: 16,
							borderRadius: '50%',
							backgroundColor: 'var(--mantine-color-red-4)',
						}}
					>
						<ExclamationMarkIcon color="white" weight="bold" size={11} />
					</span>
					{field.state.meta.errors.map((err) => err.message).join(',')}
				</Text>
			) : null}
			{field.state.meta.isValidating ? 'Validating...' : null}
		</>
	);
}
