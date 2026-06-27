import type { todos } from './schema';

export type Todo = typeof todos.$inferSelect;
export type TodoInsert = typeof todos.$inferInsert;
