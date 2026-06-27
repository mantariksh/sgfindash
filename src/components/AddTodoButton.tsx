import { Button, Modal, Text } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { CreateTodoForm } from './CreateTodoForm';

export function AddTodoButton() {
	const [opened, { open, close }] = useDisclosure(false);

	return (
		<>
			<Modal
				opened={opened}
				onClose={close}
				title={
					<Text fw="bold" size="lg">
						Create Todo
					</Text>
				}
			>
				<CreateTodoForm onFormSubmit={close} />
			</Modal>

			<Button onClick={open}>Add Todo</Button>
		</>
	);
}
