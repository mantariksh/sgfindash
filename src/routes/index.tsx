import { SignInButton, useUser } from '@clerk/tanstack-react-start';
import {
	Alert,
	Box,
	Button,
	Center,
	Container,
	Group,
	Loader,
	Text,
	Title,
} from '@mantine/core';
import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { DashboardSection } from '#/components/DashboardSection';
import { OnboardingScreen } from '#/components/OnboardingScreen';
import { PlanTabs } from '#/components/PlanTabs';
import { StickyStrip } from '#/components/StickyStrip';
import HeaderUser from '#/integrations/clerk/header-user';
import type { TabKey } from '#/plan/fields';
import { PlanProvider, usePlan } from '#/plan/usePlan';

/**
 * The whole product is one public page (UX.md): dashboard on top, input tabs
 * below, a sticky strip once the dashboard scrolls away. Anonymous visitors
 * get onboarding and a device-local plan; signing in moves it to the account.
 */

export const Route = createFileRoute('/')({
	component: () => (
		<PlanProvider>
			<HomePage />
		</PlanProvider>
	),
});

function HomePage() {
	const { phase, storage, completeOnboarding } = usePlan();
	const { isSignedIn } = useUser();

	const [activeTab, setActiveTab] = useState<TabKey>('income');
	const [stripVisible, setStripVisible] = useState(false);
	const headlineRef = useRef<HTMLDivElement | null>(null);
	const tabsRef = useRef<HTMLDivElement | null>(null);

	// The strip appears exactly while the headline figures are off screen.
	useEffect(() => {
		const headline = headlineRef.current;
		if (!headline || phase !== 'ready') return;
		const observer = new IntersectionObserver(
			([entry]) => setStripVisible(!entry.isIntersecting),
			{ threshold: 0 },
		);
		observer.observe(headline);
		return () => observer.disconnect();
	}, [phase]);

	function openTab(tab: TabKey) {
		setActiveTab(tab);
		tabsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
	}

	return (
		<>
			<StickyStrip visible={stripVisible && phase === 'ready'} />
			<Container size="lg" py="md">
				<Group justify="space-between" mb="lg">
					<Title order={3}>SG Retirement Planner</Title>
					{isSignedIn ? (
						<HeaderUser />
					) : (
						<SignInButton mode="modal">
							<Button variant="subtle" size="xs">
								Log in
							</Button>
						</SignInButton>
					)}
				</Group>

				{phase === 'loading' && (
					<Center py={120}>
						<Loader />
					</Center>
				)}

				{phase === 'onboarding' && (
					<OnboardingScreen onComplete={completeOnboarding} />
				)}

				{phase === 'ready' && (
					<>
						{storage === 'local' && (
							<Alert color="gray" variant="light" mb="md">
								<Group gap="xs" justify="space-between">
									<Text size="sm">
										Your plan is saved on this device only. Create a free
										account to keep it across devices.
									</Text>
									<SignInButton mode="modal">
										<Button size="xs" variant="light">
											Create account
										</Button>
									</SignInButton>
								</Group>
							</Alert>
						)}

						<DashboardSection onOpenTab={openTab} headlineRef={headlineRef} />

						<Box ref={tabsRef} mt="xl" pt="md">
							<PlanTabs activeTab={activeTab} onTabChange={setActiveTab} />
						</Box>
					</>
				)}
			</Container>
		</>
	);
}
