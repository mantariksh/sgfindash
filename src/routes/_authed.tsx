import { SignIn } from '@clerk/tanstack-react-start';
import { Center } from '@mantine/core';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/_authed')({
	beforeLoad: ({ context }) => {
		if (!context.userId) {
			throw new Error('Not authenticated');
		}
	},
	errorComponent: ({ error }) => {
		if (error.message === 'Not authenticated') {
			return (
				<Center h="100vh">
					<SignIn routing="hash" forceRedirectUrl="/" />
				</Center>
			);
		}

		throw error;
	},
});
