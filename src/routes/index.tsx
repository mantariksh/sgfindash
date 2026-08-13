import { SignInButton } from '@clerk/tanstack-react-start';
import {
	ActionIcon,
	Box,
	Button,
	Center,
	Container,
	Group,
	Loader,
	Text,
} from '@mantine/core';
import { createFileRoute } from '@tanstack/react-router';
import { Info, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AppHeader } from '#/components/AppHeader';
import { DashboardSection } from '#/components/DashboardSection';
import { OnboardingScreen } from '#/components/OnboardingScreen';
import { PlanTabs } from '#/components/PlanTabs';
import { StickyStrip } from '#/components/StickyStrip';
import { SubscribeModal } from '#/components/SubscribeModal';
import { computeCompleteness } from '#/plan/completeness';
import type { TabKey } from '#/plan/fields';
import { PlanProvider, usePlan } from '#/plan/usePlan';

/**
 * The whole product is one public page (UX.md): dashboard on top, input tabs
 * below, a sticky strip once the dashboard scrolls away. Anonymous visitors get
 * onboarding and a device-local plan; signing in moves it to the account.
 */

export const Route = createFileRoute('/')({
	component: () => (
		<PlanProvider>
			<HomePage />
		</PlanProvider>
	),
});

function HomePage() {
	const { phase, storage, inputs, touched, subscribed, completeOnboarding } =
		usePlan();

	const [activeTab, setActiveTab] = useState<TabKey>('income');
	const [stripVisible, setStripVisible] = useState(false);
	const [bannerDismissed, setBannerDismissed] = useState(false);
	/** The tab that triggered the paywall — we return the user to it on success. */
	const [subscribeTab, setSubscribeTab] = useState<TabKey | null>(null);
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

	const completeness = useMemo(
		() => computeCompleteness(inputs, touched, subscribed),
		[inputs, touched, subscribed],
	);

	function openTab(tab: TabKey) {
		setActiveTab(tab);
		tabsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
	}

	// UX.md flow 3.3: on success, back to the tab they were trying to open —
	// not the dashboard.
	function onUnlocked(tab: TabKey) {
		setSubscribeTab(null);
		openTab(tab);
	}

	const showBanner =
		phase === 'ready' && !bannerDismissed && completeness.percent < 30;

	return (
		<>
			<StickyStrip visible={stripVisible && phase === 'ready'} />
			<AppHeader showSaveState={phase === 'ready'} />

			{/*
			 * UX.md flow 1.4: the dashboard is populated immediately from seeded
			 * Singaporean defaults and says so — not an empty or apologetic first
			 * impression. For anonymous visitors the same bar carries the device
			 * caveat and the way out of it (flow 1.6).
			 */}
			{showBanner && (
				<Box bg="ocean.0" py="xs">
					<Container size="lg">
						<Group justify="space-between" wrap="nowrap" gap="md">
							<Group gap={8} wrap="nowrap">
								<Info size={15} color="var(--mantine-color-ocean-7)" />
								<Text size="sm" c="ink.8">
									Estimated from a typical {inputs.facts.currentAge}-year-old in
									Singapore. Edit anything below to personalise.
								</Text>
							</Group>
							<Group gap="xs" wrap="nowrap">
								{storage === 'local' && (
									<SignInButton mode="modal">
										<Button size="compact-xs" variant="light">
											Create a free account
										</Button>
									</SignInButton>
								)}
								<ActionIcon
									variant="subtle"
									color="gray"
									size="sm"
									aria-label="Dismiss"
									onClick={() => setBannerDismissed(true)}
								>
									<X size={14} />
								</ActionIcon>
							</Group>
						</Group>
					</Container>
				</Box>
			)}

			<Container size="lg" py="xl">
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
						<DashboardSection
							onOpenTab={openTab}
							onUnlock={setSubscribeTab}
							headlineRef={headlineRef}
						/>

						<Box ref={tabsRef} mt={64} pt="md">
							<PlanTabs
								activeTab={activeTab}
								onTabChange={setActiveTab}
								onSubscribe={setSubscribeTab}
							/>
						</Box>
					</>
				)}
			</Container>

			<SubscribeModal
				tab={subscribeTab}
				onClose={() => setSubscribeTab(null)}
				onUnlocked={onUnlocked}
			/>
		</>
	);
}
