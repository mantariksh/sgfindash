import { auth } from '@clerk/tanstack-react-start/server';
import { MantineProvider } from '@mantine/core';
import { Notifications } from '@mantine/notifications';
import { TanStackDevtools } from '@tanstack/react-devtools';
import type { QueryClient } from '@tanstack/react-query';
import {
	createRootRouteWithContext,
	HeadContent,
	Scripts,
} from '@tanstack/react-router';
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools';
import { createServerFn } from '@tanstack/react-start';
import { theme } from '#/theme/theme';
import ClerkProvider from '../integrations/clerk/provider';
import TanStackQueryDevtools from '../integrations/tanstack-query/devtools';

import '@mantine/core/styles.css';
import '@mantine/notifications/styles.css';
// Kinetic Finance motion + surface tokens; must load after Mantine's reset.
import '#/styles/app.css';

interface MyRouterContext {
	queryClient: QueryClient;
}

// auth() only runs on the server, so read the Clerk session through a server
// function that beforeLoad can call on both the server and the client.
const fetchClerkAuth = createServerFn({ method: 'GET' }).handler(async () => {
	const { userId } = await auth();
	return { userId };
});

export const Route = createRootRouteWithContext<MyRouterContext>()({
	beforeLoad: async () => {
		const { userId } = await fetchClerkAuth();
		return { userId };
	},
	head: () => ({
		meta: [
			{
				charSet: 'utf-8',
			},
			{
				name: 'viewport',
				content: 'width=device-width, initial-scale=1',
			},
			{
				title: 'SG Retirement Planner',
			},
		],
		links: [
			// DESIGN.md sets Inter across the whole type scale.
			{ rel: 'preconnect', href: 'https://fonts.googleapis.com' },
			{
				rel: 'preconnect',
				href: 'https://fonts.gstatic.com',
				crossOrigin: 'anonymous',
			},
			{
				rel: 'stylesheet',
				href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap',
			},
		],
	}),
	shellComponent: RootDocument,
});

function RootDocument({ children }: { children: React.ReactNode }) {
	return (
		<html lang="en">
			<head>
				<HeadContent />
			</head>
			<body>
				<ClerkProvider>
					<MantineProvider theme={theme}>
						<Notifications />
						{children}
						<TanStackDevtools
							config={{
								position: 'bottom-right',
							}}
							plugins={[
								{
									name: 'Tanstack Router',
									render: <TanStackRouterDevtoolsPanel />,
								},
								TanStackQueryDevtools,
							]}
						/>
					</MantineProvider>
				</ClerkProvider>
				<Scripts />
			</body>
		</html>
	);
}
