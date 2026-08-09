import { z } from 'zod';
import {
	type PlanInputs,
	PlanInputsSchema,
	type TouchedFields,
} from '#/db/schema';

/**
 * Device-local persistence for anonymous visitors (UX.md onboarding flow):
 * work survives refresh but lives on this device only until an account exists,
 * at which point it migrates to the server and is cleared here.
 */

const STORAGE_KEY = 'sgfindash.plan.v1';

const StoredSchema = z.object({
	inputs: PlanInputsSchema,
	/** Dates as ISO strings — JSON has no Date. */
	touched: z.record(z.string(), z.record(z.string(), z.iso.datetime())),
});

export interface LocalPlan {
	inputs: PlanInputs;
	touched: TouchedFields;
}

export function readLocalPlan(): LocalPlan | null {
	if (typeof window === 'undefined') return null;
	const raw = window.localStorage.getItem(STORAGE_KEY);
	if (!raw) return null;

	let json: unknown;
	try {
		json = JSON.parse(raw);
	} catch {
		return null;
	}
	// A stored plan from an older schema simply fails validation and is treated
	// as absent — the user re-onboards rather than crashing on stale data.
	const parsed = StoredSchema.safeParse(json);
	if (!parsed.success) return null;

	const touched: TouchedFields = {};
	for (const [section, fields] of Object.entries(parsed.data.touched)) {
		touched[section] = Object.fromEntries(
			Object.entries(fields).map(([field, iso]) => [field, new Date(iso)]),
		);
	}
	return { inputs: parsed.data.inputs, touched };
}

export function writeLocalPlan(plan: LocalPlan): void {
	if (typeof window === 'undefined') return;
	const touched: Record<string, Record<string, string>> = {};
	for (const [section, fields] of Object.entries(plan.touched)) {
		touched[section] = Object.fromEntries(
			Object.entries(fields).map(([field, date]) => [
				field,
				date.toISOString(),
			]),
		);
	}
	window.localStorage.setItem(
		STORAGE_KEY,
		JSON.stringify({ inputs: plan.inputs, touched }),
	);
}

export function clearLocalPlan(): void {
	if (typeof window === 'undefined') return;
	window.localStorage.removeItem(STORAGE_KEY);
}
