import { Card, Text } from '@mantine/core';
import type { Todo } from '#/db/types';

interface TodoListProps {
	todos: Todo[];
}

export function TodoList({ todos }: TodoListProps) {
	if (!todos || todos.length === 0) {
		return <p className="text-gray-500 italic">No todos found. Add some!</p>;
	}

	return (
		<>
			{todos.map((todo) => (
				<Card key={todo.id} bg="white" p="sm" bdrs="lg" shadow="md" withBorder>
					<Text fw={700} size="lg" mb={2}>
						{todo.title}
					</Text>
					<Text color="gray">{todo.description}</Text>
				</Card>
			))}
		</>
	);
}
