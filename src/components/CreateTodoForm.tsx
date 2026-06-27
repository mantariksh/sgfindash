import { Button, Flex, Stack, TextInput } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useForm } from '@tanstack/react-form';
import { useRouter } from '@tanstack/react-router';
import z from 'zod';
import { insertTodoHandler } from '#/serverActions/todoActions';
import { FieldInfo } from './Fieldinfo';

export const createTodoFormSchema = z.object({
	title: z.string().nonempty('Title cannot be empty'),
	description: z.string().nonempty('Description cannot be empty'),
});

export interface CreateTodoFormValues {
	title: string;
	description: string;
}

export interface CreateTodoFormProps {
	onFormSubmit: () => void;
}

export function CreateTodoForm({ onFormSubmit }: CreateTodoFormProps) {
	const router = useRouter();
	const form = useForm({
		defaultValues: {
			title: '',
			description: '',
		},
		validators: {
			onChange: createTodoFormSchema,
		},
		onSubmit: async ({ value }) => {
			try {
				await insertTodoHandler({
					data: value,
				});
				notifications.show({
					message: 'Added todo',
					color: 'green',
				});
				onFormSubmit();
				router.invalidate();
			} catch {
				notifications.show({
					message: 'Failed to add todo',
					color: 'red',
				});
			}
		},
	});

	return (
		<form
			onSubmit={(e) => {
				e.preventDefault();
				e.stopPropagation();
				form.handleSubmit();
			}}
		>
			<Stack gap="lg">
				<form.Field name="title">
					{(field) => (
						<Stack gap="xs">
							<TextInput
								label="Title"
								value={field.state.value}
								onBlur={field.handleBlur}
								onChange={(e) => field.handleChange(e.target.value)}
							/>
							<FieldInfo field={field} />
						</Stack>
					)}
				</form.Field>
				<form.Field name="description">
					{(field) => (
						<Stack gap="xs">
							<TextInput
								label="Description"
								value={field.state.value}
								onBlur={field.handleBlur}
								onChange={(e) => field.handleChange(e.target.value)}
							/>
							<FieldInfo field={field} />
						</Stack>
					)}
				</form.Field>
				<Flex justify={'flex-end'}>
					<form.Subscribe
						selector={(state) => [state.canSubmit, state.isSubmitting]}
					>
						{([canSubmit, isSubmitting]) => (
							<Button
								type="submit"
								disabled={!canSubmit}
								loading={isSubmitting}
							>
								Submit
							</Button>
						)}
					</form.Subscribe>
				</Flex>
			</Stack>
		</form>
	);
}
