import { useUser } from '@clerk/tanstack-react-start';
import { notifications } from '@mantine/notifications';
import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useRef,
	useState,
} from 'react';
import {
	DEFAULT_PLAN_INPUTS,
	type PlanInputs,
	type PlanInputsPatch,
	type TouchedFields,
} from '#/db/schema';
import {
	type EngineResults,
	solvePlan,
	validatePlanInputs,
} from '#/model/engine';
import { computeScenarios, type ScenarioLine } from '#/model/scenarios';
import {
	confirmFieldHandler,
	getPlanHandler,
	migratePlanHandler,
	patchPlanHandler,
	subscribeHandler,
} from '#/serverActions/planActions';
import { clearLocalPlan, readLocalPlan, writeLocalPlan } from './local-plan';

/**
 * One hook owning the whole plan lifecycle:
 *
 * - Anonymous: plan lives in localStorage; first visit gets onboarding.
 * - Signed in: plan lives on the server (seeded on first sight); an edited
 *   local plan migrates into a never-edited account, then the device copy is
 *   cleared (UX.md flows 1–2).
 * - Edits apply optimistically and recompute the model synchronously — the
 *   input→output feedback loop is the product — then persist behind a
 *   debounce (server) or immediately (localStorage).
 */

export interface OnboardingAnswers {
	currentAge: number;
	retirementAge: number;
	liquidAssets: number;
}

interface PlanState {
	inputs: PlanInputs;
	touched: TouchedFields;
	subscribed: boolean;
	storage: 'local' | 'server';
}

/**
 * Drives the header's save pill. Persistence is a side effect of editing, never
 * a blocking state — DESIGN.md signature motion 10 is a gentle breathe, never a
 * spinner.
 */
export type SaveState = 'idle' | 'saving' | 'saved' | 'error';

export interface PlanContextValue {
	phase: 'loading' | 'onboarding' | 'ready';
	isSignedIn: boolean;
	storage: 'local' | 'server';
	inputs: PlanInputs;
	touched: TouchedFields;
	subscribed: boolean;
	saveState: SaveState;
	/** `null` while inputs are structurally invalid — see `issues`. */
	results: EngineResults | null;
	scenarios: ScenarioLine[] | null;
	issues: string[];
	patchField: (section: keyof PlanInputs, field: string, value: number) => void;
	confirmField: (section: keyof PlanInputs, field: string) => void;
	/** Put a field back on the seeded default (the Assumptions tab's reset chip). */
	resetField: (section: keyof PlanInputs, field: string) => void;
	completeOnboarding: (answers: OnboardingAnswers) => void;
	subscribe: () => Promise<void>;
}

const PlanContext = createContext<PlanContextValue | null>(null);

const PATCH_DEBOUNCE_MS = 600;

export function PlanProvider({ children }: { children: ReactNode }) {
	const { isLoaded, isSignedIn } = useUser();
	const [state, setState] = useState<PlanState | null>(null);
	const [booted, setBooted] = useState(false);
	const [saveState, setSaveState] = useState<SaveState>('idle');

	// Event handlers read the latest state through a ref so a burst of edits
	// between renders never works from a stale snapshot.
	const stateRef = useRef<PlanState | null>(null);
	stateRef.current = state;

	// Server patches accumulate here between debounced flushes.
	const pendingPatchRef = useRef<PlanInputsPatch>({});
	const flushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	// --- Boot: decide where the plan lives -----------------------------------
	useEffect(() => {
		if (!isLoaded) return;
		let cancelled = false;

		if (!isSignedIn) {
			const local = readLocalPlan();
			setState(
				local
					? {
							inputs: local.inputs,
							touched: local.touched,
							subscribed: false,
							storage: 'local',
						}
					: null,
			);
			setBooted(true);
			return;
		}

		(async () => {
			try {
				let plan = await getPlanHandler();
				const local = readLocalPlan();
				const localEdited = local && Object.keys(local.touched).length > 0;
				const serverUntouched = Object.keys(plan.touched).length === 0;
				if (local && localEdited && serverUntouched) {
					plan = await migratePlanHandler({
						data: { inputs: local.inputs, touched: local.touched },
					});
				}
				// Server is now the source of truth either way.
				clearLocalPlan();
				if (cancelled) return;
				setState({
					inputs: plan.inputs,
					touched: normaliseTouched(plan.touched),
					subscribed: plan.subscribed,
					storage: 'server',
				});
				setBooted(true);
			} catch (error) {
				if (cancelled) return;
				notifications.show({
					message: 'Could not load your plan. Please refresh.',
					color: 'red',
				});
				console.error(error);
			}
		})();

		return () => {
			cancelled = true;
		};
	}, [isLoaded, isSignedIn]);

	// --- Persistence ----------------------------------------------------------

	const flushServerPatch = useCallback(() => {
		flushTimerRef.current = null;
		const patch = pendingPatchRef.current;
		if (Object.keys(patch).length === 0) return;
		pendingPatchRef.current = {};
		patchPlanHandler({ data: patch })
			.then(() => setSaveState('saved'))
			.catch((error) => {
				console.error(error);
				setSaveState('error');
				notifications.show({
					message: 'Saving failed — your latest edits may not be stored.',
					color: 'red',
				});
			});
	}, []);

	const persist = useCallback(
		(
			next: PlanState,
			section: keyof PlanInputs,
			field: string,
			value: number,
		) => {
			if (next.storage === 'local') {
				writeLocalPlan({ inputs: next.inputs, touched: next.touched });
				// localStorage is synchronous — by the time this returns it is stored.
				setSaveState('saved');
				return;
			}
			setSaveState('saving');
			const pending = pendingPatchRef.current as Record<
				string,
				Record<string, number>
			>;
			pending[section] = { ...pending[section], [field]: value };
			if (flushTimerRef.current) clearTimeout(flushTimerRef.current);
			flushTimerRef.current = setTimeout(flushServerPatch, PATCH_DEBOUNCE_MS);
		},
		[flushServerPatch],
	);

	// --- Actions --------------------------------------------------------------

	const patchField = useCallback(
		(section: keyof PlanInputs, field: string, value: number) => {
			const current = stateRef.current;
			if (current === null || !Number.isFinite(value)) return;
			const next: PlanState = {
				...current,
				inputs: {
					...current.inputs,
					[section]: {
						...current.inputs[section],
						[field]: value,
					},
				},
				touched: {
					...current.touched,
					[section]: { ...current.touched[section], [field]: new Date() },
				},
			};
			setState(next);
			persist(next, section, field, value);
		},
		[persist],
	);

	const confirmField = useCallback(
		(section: keyof PlanInputs, field: string) => {
			const current = stateRef.current;
			if (current === null) return;
			const next: PlanState = {
				...current,
				touched: {
					...current.touched,
					[section]: { ...current.touched[section], [field]: new Date() },
				},
			};
			setState(next);
			if (next.storage === 'local') {
				writeLocalPlan({ inputs: next.inputs, touched: next.touched });
				setSaveState('saved');
			} else {
				setSaveState('saving');
				confirmFieldHandler({ data: { section, field } })
					.then(() => setSaveState('saved'))
					.catch((error) => {
						console.error(error);
						setSaveState('error');
					});
			}
		},
		[],
	);

	/**
	 * The Assumptions tab's reset chip. This puts the *value* back on the seeded
	 * default but leaves the field marked as touched: choosing to keep the
	 * default is still the user's own decision about their plan, and unstamping
	 * it would quietly walk the completeness meter backwards (invariant 6).
	 */
	const resetField = useCallback(
		(section: keyof PlanInputs, field: string) => {
			const defaults = DEFAULT_PLAN_INPUTS[section] as Record<string, number>;
			const value = defaults?.[field];
			if (value === undefined) return;
			patchField(section, field, value);
		},
		[patchField],
	);

	const completeOnboarding = useCallback((answers: OnboardingAnswers) => {
		const currentAge = Math.min(
			Math.max(Math.round(answers.currentAge), 18),
			64,
		);
		const retirementAge = Math.min(
			Math.max(Math.round(answers.retirementAge), currentAge),
			65,
		);
		const inputs = structuredClone(DEFAULT_PLAN_INPUTS);
		inputs.facts.currentAge = currentAge;
		inputs.decisions.retirementAge = retirementAge;
		inputs.facts.currentLiquidAssets = answers.liquidAssets;
		// The §9.3 table's seeded 31–55 range is fixture-specific; anchor it to
		// the user's own timeline instead.
		inputs.projectionTable.fromAge = currentAge + 1;
		inputs.projectionTable.toAge = Math.min(currentAge + 25, 70);

		const now = new Date();
		const touched: TouchedFields = {
			facts: { currentAge: now, currentLiquidAssets: now },
			decisions: { retirementAge: now },
		};

		const next: PlanState = {
			inputs,
			touched,
			subscribed: false,
			storage: 'local',
		};
		writeLocalPlan({ inputs, touched });
		setState(next);
		setSaveState('saved');
	}, []);

	const subscribe = useCallback(async () => {
		const current = stateRef.current;
		if (current === null || current.storage !== 'server') {
			throw new Error('Subscribing requires an account.');
		}
		const plan = await subscribeHandler();
		setState({
			...current,
			subscribed: plan.subscribed,
		});
	}, []);

	// --- Derived model output -------------------------------------------------

	const inputs = state?.inputs ?? DEFAULT_PLAN_INPUTS;
	const derived = useMemo(() => {
		const issues = validatePlanInputs(inputs);
		if (issues.length > 0) {
			return { results: null, scenarios: null, issues };
		}
		return {
			results: solvePlan(inputs),
			scenarios: computeScenarios(inputs),
			issues,
		};
	}, [inputs]);

	const value: PlanContextValue = {
		phase: !booted ? 'loading' : state === null ? 'onboarding' : 'ready',
		isSignedIn: isSignedIn ?? false,
		storage: state?.storage ?? 'local',
		inputs,
		touched: state?.touched ?? {},
		subscribed: state?.subscribed ?? false,
		saveState,
		results: derived.results,
		scenarios: derived.scenarios,
		issues: derived.issues,
		patchField,
		confirmField,
		resetField,
		completeOnboarding,
		subscribe,
	};

	return <PlanContext.Provider value={value}>{children}</PlanContext.Provider>;
}

export function usePlan(): PlanContextValue {
	const value = useContext(PlanContext);
	if (!value) {
		throw new Error('usePlan must be used inside a PlanProvider.');
	}
	return value;
}

/**
 * Dates crossing the server-function boundary are revived by the serializer,
 * but coerce defensively so a stray ISO string cannot poison staleness math.
 */
function normaliseTouched(touched: TouchedFields): TouchedFields {
	const result: TouchedFields = {};
	for (const [section, fields] of Object.entries(touched)) {
		result[section] = Object.fromEntries(
			Object.entries(fields).map(([field, date]) => [
				field,
				date instanceof Date ? date : new Date(date as unknown as string),
			]),
		);
	}
	return result;
}
