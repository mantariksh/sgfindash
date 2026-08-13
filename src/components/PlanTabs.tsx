import {
	Accordion,
	Badge,
	Box,
	Button,
	Card,
	Grid,
	Group,
	SimpleGrid,
	Stack,
	Tabs,
	Text,
	Title,
	UnstyledButton,
} from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import {
	ArrowRight,
	Coins,
	Home,
	Landmark,
	Lock,
	PiggyBank,
	Receipt,
	SlidersHorizontal,
	Wallet,
} from 'lucide-react';
import { AssumptionsPanel } from '#/components/AssumptionsPanel';
import { CpfProjectionCard } from '#/components/CpfProjectionCard';
import { LockedPanel } from '#/components/LockedPanel';
import { PlanField } from '#/components/PlanField';
import { WhatThisChangesCard } from '#/components/WhatThisChangesCard';
import {
	fieldsForTab,
	isTouched,
	nextTab,
	TABS,
	type TabDef,
	type TabKey,
} from '#/plan/fields';
import { usePlan } from '#/plan/usePlan';

/**
 * UX.md input tabs: seven tabs, each field pre-seeded with a default that is
 * visually distinguishable from user-entered values. Gated tabs stay visible —
 * their seeded values are shown read-only with a pitch naming exactly which
 * assumption is standing in for the user's real number.
 *
 * Seven tabs will not fit across a phone, so below ~48em the tab bar becomes a
 * horizontally scrollable strip over accordion sections (UX.md "Mobile";
 * design/stitch 09-mobile-tabs).
 */

const TAB_ICONS: Record<TabKey, typeof Wallet> = {
	income: Wallet,
	expenses: Receipt,
	cpf: Landmark,
	srs: PiggyBank,
	property: Home,
	otherAssets: Coins,
	assumptions: SlidersHorizontal,
};

interface PlanTabsProps {
	activeTab: TabKey;
	onTabChange: (tab: TabKey) => void;
	/** Opens the paywall, remembering which tab to come back to. */
	onSubscribe: (tab: TabKey) => void;
}

export function PlanTabs({
	activeTab,
	onTabChange,
	onSubscribe,
}: PlanTabsProps) {
	const isMobile = useMediaQuery('(max-width: 48em)');

	return isMobile ? (
		<MobileTabs
			activeTab={activeTab}
			onTabChange={onTabChange}
			onSubscribe={onSubscribe}
		/>
	) : (
		<DesktopTabs
			activeTab={activeTab}
			onTabChange={onTabChange}
			onSubscribe={onSubscribe}
		/>
	);
}

/** Per-tab completion, the fraction shown beside each tab label. */
function useCompletion(tab: TabKey) {
	const { touched } = usePlan();
	const fields = fieldsForTab(tab);
	return {
		done: fields.filter((def) => isTouched(touched, def)).length,
		total: fields.length,
	};
}

function DesktopTabs({ activeTab, onTabChange, onSubscribe }: PlanTabsProps) {
	const { subscribed } = usePlan();

	return (
		<Tabs
			value={activeTab}
			onChange={(value) => value && onTabChange(value as TabKey)}
			keepMounted={false}
		>
			<Tabs.List style={{ flexWrap: 'nowrap' }} className="kf-scroll-x">
				{TABS.map((tab) => (
					<TabControl
						key={tab.key}
						tab={tab}
						locked={!tab.free && !subscribed}
					/>
				))}
			</Tabs.List>

			{TABS.map((tab) => (
				<Tabs.Panel key={tab.key} value={tab.key} pt="xl">
					<TabPanelBody
						tab={tab}
						locked={!tab.free && !subscribed}
						onTabChange={onTabChange}
						onSubscribe={onSubscribe}
					/>
				</Tabs.Panel>
			))}
		</Tabs>
	);
}

function TabControl({ tab, locked }: { tab: TabDef; locked: boolean }) {
	const { done, total } = useCompletion(tab.key);
	const complete = done === total;

	return (
		<Tabs.Tab
			value={tab.key}
			className={locked ? 'kf-lock-hover' : undefined}
			leftSection={
				locked ? (
					<Box className="kf-lock" style={{ lineHeight: 0 }}>
						<Lock size={13} />
					</Box>
				) : undefined
			}
			rightSection={
				locked ? undefined : (
					<Badge
						size="xs"
						variant={complete ? 'light' : 'transparent'}
						color={complete ? 'emerald' : 'gray'}
						className="kf-num"
						px={complete ? undefined : 0}
					>
						{done}/{total}
					</Badge>
				)
			}
		>
			{tab.label}
		</Tabs.Tab>
	);
}

/**
 * A tab's contents. The Assumptions tab is its own surface (an audit list, not
 * a form) and runs full width; every other tab is a two-column form with the
 * live consequences of the edits pinned beside it.
 */
function TabPanelBody({
	tab,
	locked,
	onTabChange,
	onSubscribe,
}: {
	tab: TabDef;
	locked: boolean;
	onTabChange: (tab: TabKey) => void;
	onSubscribe: (tab: TabKey) => void;
}) {
	const next = nextTab(tab.key);
	const fields = fieldsForTab(tab.key);

	const heading = (
		<Stack gap={4} mb="lg">
			<Title order={1}>{tab.label}</Title>
			<Text size="sm" c="ink.7" maw={620}>
				{tab.description}
			</Text>
		</Stack>
	);

	if (tab.key === 'assumptions') {
		return (
			<Box className="kf-panel-in">
				{heading}
				{locked ? (
					<LockedPanel tab={tab.key} onSubscribe={() => onSubscribe(tab.key)} />
				) : (
					<AssumptionsPanel locked={locked} />
				)}
			</Box>
		);
	}

	return (
		<Box className="kf-panel-in">
			<Grid gap="xl">
				<Grid.Col span={{ base: 12, md: 8 }}>
					{heading}
					{locked ? (
						<LockedPanel
							tab={tab.key}
							onSubscribe={() => onSubscribe(tab.key)}
						/>
					) : (
						<SimpleGrid
							cols={{ base: 1, sm: 2 }}
							spacing="md"
							className="kf-stagger"
						>
							{fields.map((def) => (
								<PlanField key={`${def.section}.${def.field}`} def={def} />
							))}
						</SimpleGrid>
					)}

					{next && (
						<Group justify="flex-end" mt="xl">
							<Button
								variant="subtle"
								rightSection={<ArrowRight size={16} />}
								onClick={() => onTabChange(next.key)}
							>
								Next: {next.label}
							</Button>
						</Group>
					)}
				</Grid.Col>

				<Grid.Col span={{ base: 12, md: 4 }}>
					{/* Keyed by tab so "what changed" measures from when you opened it. */}
					{tab.key === 'cpf' ? (
						<CpfProjectionCard />
					) : (
						<WhatThisChangesCard key={tab.key} />
					)}
				</Grid.Col>
			</Grid>
		</Box>
	);
}

/**
 * Phones: a horizontally scrollable strip of tab pills over accordion sections.
 * The strip and the accordion are the same control — tapping a pill opens its
 * section — so there is only ever one idea of "where am I".
 */
function MobileTabs({ activeTab, onTabChange, onSubscribe }: PlanTabsProps) {
	const { subscribed } = usePlan();

	return (
		<Stack gap="md">
			<Group gap="xs" wrap="nowrap" className="kf-scroll-x" pb={4}>
				{TABS.map((tab) => {
					const locked = !tab.free && !subscribed;
					const active = tab.key === activeTab;
					return (
						<UnstyledButton
							key={tab.key}
							onClick={() => onTabChange(tab.key)}
							px="md"
							py={6}
							style={{
								flexShrink: 0,
								borderRadius: 9999,
								background: active
									? 'var(--mantine-color-ocean-6)'
									: 'var(--mantine-color-ink-1)',
								color: active ? '#ffffff' : 'var(--mantine-color-ink-8)',
								transition: 'background var(--dur-instant) var(--ease-out)',
							}}
						>
							<Group gap={5} wrap="nowrap">
								<Text size="sm" fw={600}>
									{tab.label}
								</Text>
								{locked && <Lock size={12} />}
							</Group>
						</UnstyledButton>
					);
				})}
			</Group>

			<Accordion
				value={activeTab}
				onChange={(value) => value && onTabChange(value as TabKey)}
				variant="separated"
				radius="md"
			>
				{TABS.map((tab) => (
					<MobileSection
						key={tab.key}
						tab={tab}
						locked={!tab.free && !subscribed}
						onSubscribe={onSubscribe}
					/>
				))}
			</Accordion>
		</Stack>
	);
}

function MobileSection({
	tab,
	locked,
	onSubscribe,
}: {
	tab: TabDef;
	locked: boolean;
	onSubscribe: (tab: TabKey) => void;
}) {
	const { done, total } = useCompletion(tab.key);
	const Icon = TAB_ICONS[tab.key];

	return (
		<Accordion.Item value={tab.key}>
			<Accordion.Control icon={<Icon size={18} />}>
				<Group gap={8} wrap="nowrap">
					<Text size="sm" fw={600}>
						{tab.label}
					</Text>
					{locked ? (
						<Group gap={4} wrap="nowrap">
							<Text size="xs" c="ink.6">
								— locked
							</Text>
							<Lock size={12} color="var(--mantine-color-ink-6)" />
						</Group>
					) : (
						<Text size="xs" c="ink.6" className="kf-num">
							— {done}/{total}
						</Text>
					)}
				</Group>
			</Accordion.Control>
			<Accordion.Panel>
				<Stack gap="md">
					<Text size="xs" c="ink.7">
						{tab.description}
					</Text>
					{locked ? (
						<LockedPanel
							tab={tab.key}
							onSubscribe={() => onSubscribe(tab.key)}
							compact
						/>
					) : tab.key === 'assumptions' ? (
						<AssumptionsPanel locked={locked} />
					) : (
						<Stack gap="md" className="kf-stagger">
							{fieldsForTab(tab.key).map((def) => (
								<PlanField key={`${def.section}.${def.field}`} def={def} />
							))}
						</Stack>
					)}
					{tab.key === 'cpf' && !locked && (
						<Card p={0} withBorder={false}>
							<CpfProjectionCard />
						</Card>
					)}
				</Stack>
			</Accordion.Panel>
		</Accordion.Item>
	);
}
