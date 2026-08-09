import { createHash } from 'node:crypto';
import type { MatchKeysAndValues } from 'mongodb';
import { plansCollection } from '#/db/collections';
import {
	DEFAULT_PLAN_INPUTS,
	normaliseEmail,
	PLAN_SCHEMA_VERSION,
	type PlanDocument,
	type PlanInputs,
	type PlanInputsPatch,
	PlanInputsPatchSchema,
	PlanInputsSchema,
	type PlanResults,
	PlanResultsSchema,
	type TouchedFields,
	TouchedFieldsSchema,
} from '#/db/schema';

/**
 * Data access for the plans collection.
 *
 * The read path is by email and the write path is by Clerk user ID. That split
 * is intentional: the user ID is the document's `_id`, so every write is a
 * single-key upsert that cannot fan out or create a duplicate, while email is
 * the human-facing handle used to look a plan up.
 */

// --- Reads --------------------------------------------------------------------

/** Returns the user's plan, or `null` if they have never saved one. */
export async function findPlanByEmail(
	email: string,
): Promise<PlanDocument | null> {
	const plans = await plansCollection();
	return plans.findOne({ email: normaliseEmail(email) });
}

/**
 * Same as `findPlanByEmail` but throws when there is no plan. Use it where a
 * missing plan is a bug rather than a first-visit.
 */
export async function getPlanByEmail(email: string): Promise<PlanDocument> {
	const plan = await findPlanByEmail(email);
	if (!plan) {
		throw new Error(`No plan found for ${normaliseEmail(email)}`);
	}
	return plan;
}

export async function findPlanByUserId(
	userId: string,
): Promise<PlanDocument | null> {
	const plans = await plansCollection();
	return plans.findOne({ _id: userId });
}

// --- Writes -------------------------------------------------------------------

/**
 * Creates the user's plan on first sight, seeded with the METHODOLOGY.md §2
 * worked example, and keeps their email in sync on every subsequent call.
 * Idempotent — safe to call on every sign-in.
 */
export async function ensurePlanByUserId(
	userId: string,
	email: string,
): Promise<PlanDocument> {
	const plans = await plansCollection();
	const now = new Date();

	const plan = await plans.findOneAndUpdate(
		{ _id: userId },
		{
			$setOnInsert: {
				schemaVersion: PLAN_SCHEMA_VERSION,
				createdAt: now,
				inputs: DEFAULT_PLAN_INPUTS,
				touched: {},
				subscribed: false,
				results: null,
			},
			$set: { email: normaliseEmail(email), updatedAt: now },
			$inc: { revision: 1 },
		},
		{ upsert: true, returnDocument: 'after' },
	);

	if (!plan) {
		// Unreachable with `upsert: true` + `returnDocument: 'after'`, but the
		// driver's type is nullable and silently returning null would be worse.
		throw new Error(`Failed to upsert plan for user ${userId}`);
	}
	return plan;
}

/**
 * Replaces the whole input set. Validates first so a malformed payload is
 * rejected before it reaches the database.
 */
export async function savePlanInputsByUserId(
	userId: string,
	inputs: PlanInputs,
): Promise<PlanDocument> {
	const parsed = PlanInputsSchema.parse(inputs);
	return applyUpdate(userId, { inputs: parsed });
}

/**
 * Updates only the fields present in `patch`, leaving every other input
 * untouched. Written as dotted `$set` paths so two concurrent section saves
 * cannot clobber each other the way a read-modify-write would. Every patched
 * field is also stamped in `touched` — a patch is by definition a user edit,
 * which is what the completeness meter and staleness prompts key off.
 */
export async function patchPlanInputsByUserId(
	userId: string,
	patch: PlanInputsPatch,
): Promise<PlanDocument> {
	const parsed = PlanInputsPatchSchema.parse(patch);
	const fields: MatchKeysAndValues<PlanDocument> = {};
	const now = new Date();

	for (const [section, values] of Object.entries(parsed)) {
		if (!values) continue;
		for (const [field, value] of Object.entries(values)) {
			if (value === undefined) continue;
			// e.g. `inputs.decisions.retirementAge`
			Reflect.set(fields, `inputs.${section}.${field}`, value);
			Reflect.set(fields, `touched.${section}.${field}`, now);
		}
	}

	if (Object.keys(fields).length === 0) {
		return getPlanByUserId(userId);
	}
	return applyUpdate(userId, fields);
}

/**
 * Re-confirms a field's current value without changing it — the "Income last
 * updated Dec 2025 — still $8,500?" one-tap recency reset.
 */
export async function confirmFieldByUserId(
	userId: string,
	section: string,
	field: string,
): Promise<PlanDocument> {
	const fields: MatchKeysAndValues<PlanDocument> = {};
	Reflect.set(fields, `touched.${section}.${field}`, new Date());
	return applyUpdate(userId, fields);
}

/**
 * Adopts a plan built anonymously in localStorage. Only fires when the account
 * plan has never been edited — an account with real data must not be clobbered
 * by whatever happened to be sitting on the device. Returns the plan either
 * way; the caller cannot tell (and does not need to know) which side won.
 */
export async function migrateLocalPlanByUserId(
	userId: string,
	inputs: PlanInputs,
	touched: TouchedFields,
): Promise<PlanDocument> {
	const existing = await getPlanByUserId(userId);
	if (Object.keys(existing.touched).length > 0) {
		return existing;
	}
	return applyUpdate(userId, {
		inputs: PlanInputsSchema.parse(inputs),
		touched: TouchedFieldsSchema.parse(touched),
	});
}

/** Test-mode unlock of the paid tier — the MVP deliberately has no payments. */
export async function setSubscribedByUserId(
	userId: string,
): Promise<PlanDocument> {
	return applyUpdate(userId, { subscribed: true });
}

/** Stores the output of a model run against the user's current inputs. */
export async function savePlanResultsByUserId(
	userId: string,
	results: PlanResults,
): Promise<PlanDocument> {
	const parsed = PlanResultsSchema.parse(results);
	return applyUpdate(userId, { results: parsed });
}

/** Drops cached results without touching inputs. */
export async function clearPlanResultsByUserId(
	userId: string,
): Promise<PlanDocument> {
	return applyUpdate(userId, { results: null });
}

export async function deletePlanByUserId(userId: string): Promise<boolean> {
	const plans = await plansCollection();
	const { deletedCount } = await plans.deleteOne({ _id: userId });
	return deletedCount === 1;
}

// --- Staleness ----------------------------------------------------------------

/**
 * Stable fingerprint of an input set. Object keys are sorted so that two
 * semantically identical inputs always hash the same regardless of the order
 * they were built in.
 */
export function fingerprintInputs(inputs: PlanInputs): string {
	return createHash('sha256').update(stableStringify(inputs)).digest('hex');
}

/**
 * True when the stored results were solved from a different input set than the
 * document currently holds — i.e. the dashboard is showing numbers that no
 * longer match the form.
 */
export function areResultsStale(plan: PlanDocument): boolean {
	if (!plan.results) return true;
	return plan.results.inputsFingerprint !== fingerprintInputs(plan.inputs);
}

// --- Internals ----------------------------------------------------------------

async function getPlanByUserId(userId: string): Promise<PlanDocument> {
	const plan = await findPlanByUserId(userId);
	if (!plan) {
		throw new Error(`No plan found for user ${userId}`);
	}
	return plan;
}

/**
 * Every write goes through here so `updatedAt` and `revision` are maintained in
 * exactly one place. Never upserts: a write to a user who has no plan is a
 * missing `ensurePlanByUserId` call, and should fail loudly rather than create
 * a half-populated document.
 */
async function applyUpdate(
	userId: string,
	fields: MatchKeysAndValues<PlanDocument>,
): Promise<PlanDocument> {
	const plans = await plansCollection();
	const plan = await plans.findOneAndUpdate(
		{ _id: userId },
		{
			$set: { ...fields, updatedAt: new Date() },
			$inc: { revision: 1 },
		},
		{ returnDocument: 'after' },
	);

	if (!plan) {
		throw new Error(
			`No plan found for user ${userId}; call ensurePlanByUserId first.`,
		);
	}
	return plan;
}

function stableStringify(value: unknown): string {
	if (value === null || typeof value !== 'object') {
		return JSON.stringify(value) ?? 'null';
	}
	if (Array.isArray(value)) {
		return `[${value.map(stableStringify).join(',')}]`;
	}
	if (value instanceof Date) {
		return JSON.stringify(value.toISOString());
	}
	const entries = Object.entries(value as Record<string, unknown>)
		.filter(([, v]) => v !== undefined)
		.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
		.map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`);
	return `{${entries.join(',')}}`;
}
