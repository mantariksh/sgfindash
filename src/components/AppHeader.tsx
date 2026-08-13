import { SignInButton, useUser } from '@clerk/tanstack-react-start';
import { Box, Button, Container, Group, Text } from '@mantine/core';
import HeaderUser from '#/integrations/clerk/header-user';
import { SavePill } from './SavePill';

/**
 * The page shell's top bar. A wordmark, the persistence state, and a small
 * "Log in" in the corner — UX.md is explicit that there is no new-vs-existing
 * fork, because self-classification is friction before any value is delivered.
 */

export function AppHeader({ showSaveState }: { showSaveState: boolean }) {
	const { isSignedIn } = useUser();

	return (
		<Box
			component="header"
			style={{
				borderBottom: '1px solid var(--kf-hairline)',
				background: 'var(--kf-surface)',
			}}
		>
			<Container size="lg">
				<Group h={56} justify="space-between" wrap="nowrap">
					<Text fw={700} fz="1.0625rem" c="ocean.7">
						SG Retirement Planner
					</Text>
					<Group gap="sm" wrap="nowrap">
						{showSaveState && <SavePill />}
						{isSignedIn ? (
							<HeaderUser />
						) : (
							<SignInButton mode="modal">
								<Button variant="subtle" size="compact-sm">
									Log in
								</Button>
							</SignInButton>
						)}
					</Group>
				</Group>
			</Container>
		</Box>
	);
}
