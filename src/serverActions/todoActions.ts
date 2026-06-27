import { createServerFn } from '@tanstack/react-start';
import z from 'zod';
import { authMiddleware } from '#/integrations/clerk/auth-middleware';
import { getTodosByUserId, insertTodo } from '#/repositories/todo.repository';

export const getTodosHandler = createServerFn({ method: 'GET' })
	.middleware([authMiddleware])
	.handler(async ({ context }) => {
		return getTodosByUserId(context.userId);
	});

const InsertTodoSchema = z.object({
	title: z.string().nonempty(),
	description: z.string().nonempty(),
});

export const insertTodoHandler = createServerFn({ method: 'POST' })
	.middleware([authMiddleware])
	.validator(InsertTodoSchema)
	.handler(async ({ data, context }) => {
		return insertTodo({
			...data,
			userId: context.userId,
		});
	});
