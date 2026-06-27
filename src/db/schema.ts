import { pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

export const todos = pgTable('todos', {
	id: serial().primaryKey(),
	userId: text().notNull(),
	title: text().notNull(),
	description: text().notNull(),
	createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const users = pgTable('users', {
	id: serial().primaryKey(),
	name: text().notNull(),
});
