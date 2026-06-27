// src/serverActions/jokesActions.ts

import { eq } from 'drizzle-orm';
import { db } from '#/db';
import { todos } from '#/db/schema';
import type { TodoInsert } from '#/db/types';

export const getAllTodos = async () => {
	const allTodos = await db.select().from(todos);
	return allTodos;
};

export const getTodosByUserId = async (userId: string) => {
	const userTodos = await db
		.select()
		.from(todos)
		.where(eq(todos.userId, userId));
	return userTodos;
};

export const insertTodo = async (todo: TodoInsert) => {
	const inserted = await db.insert(todos).values(todo).returning();
	return inserted;
};
