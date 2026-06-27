import { auth } from '@clerk/tanstack-react-start/server';
import { createMiddleware } from '@tanstack/react-start';

/**
 * Server-function middleware that guarantees a signed-in user. Attach it with
 * `.middleware([authMiddleware])` and read the authenticated `userId` from the
 * handler's `context` instead of re-running the auth check in every action.
 */
export const authMiddleware = createMiddleware({ type: 'function' }).server(
	async ({ next }) => {
		const { isAuthenticated, userId } = await auth();
		if (!isAuthenticated) {
			throw new Error('You must be signed in.');
		}
		return next({ context: { userId } });
	},
);
