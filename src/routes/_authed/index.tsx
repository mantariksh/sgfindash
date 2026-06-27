import { AppShell, Box, Burger, Flex, NavLink, Text } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { createFileRoute, Link, useRouterState } from '@tanstack/react-router';
import { AddTodoButton } from '#/components/AddTodoButton';
import { TodoList } from '#/components/TodoList';
import HeaderUser from '#/integrations/clerk/header-user';
import { getTodosHandler } from '#/serverActions/todoActions';

export const Route = createFileRoute('/_authed/')({
	loader: async () => {
		return getTodosHandler();
	},
	component: Home,
});

function ReactLogo() {
	return (
		<svg
			width={36}
			height={36}
			viewBox="-11.5 -10.23174 23 20.46348"
			fill="#61dafb"
			role="img"
			aria-label="React logo"
		>
			<circle r="2.05" />
			<g stroke="#61dafb" strokeWidth="1" fill="none">
				<ellipse rx="11" ry="4.2" />
				<ellipse rx="11" ry="4.2" transform="rotate(60)" />
				<ellipse rx="11" ry="4.2" transform="rotate(120)" />
			</g>
		</svg>
	);
}

function Home() {
	const [opened, { toggle }] = useDisclosure();
	const todos = Route.useLoaderData() || [];
	const pathname = useRouterState({ select: (s) => s.location.pathname });

	return (
		<AppShell
			padding="md"
			header={{ height: 60 }}
			navbar={{
				width: 300,
				breakpoint: 'sm',
				collapsed: { mobile: !opened },
			}}
		>
			<AppShell.Header>
				<Flex h="100%" px="md" align="center" justify="space-between">
					<Flex align="center" gap="sm">
						<Burger
							opened={opened}
							onClick={toggle}
							hiddenFrom="sm"
							size="sm"
						/>
						<ReactLogo />
					</Flex>
					<HeaderUser />
				</Flex>
			</AppShell.Header>

			<AppShell.Navbar p="md">
				<NavLink
					component={Link}
					to="/"
					label="Todos"
					active={pathname === '/'}
					onClick={() => opened && toggle()}
					styles={{ root: { borderRadius: 'var(--mantine-radius-sm)' } }}
				/>
			</AppShell.Navbar>

			<AppShell.Main>
				<Box mx="auto">
					<Flex gap="md" direction="column">
						<Flex justify="space-between">
							<Text fw={500} size="xl">
								Todos Collection
							</Text>
							<AddTodoButton />
						</Flex>
						<TodoList todos={todos} />
					</Flex>
				</Box>
			</AppShell.Main>
		</AppShell>
	);
}
