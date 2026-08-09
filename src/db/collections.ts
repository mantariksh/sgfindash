import type { Collection } from 'mongodb';
import { getDb } from './mongo';
import { PLANS_COLLECTION, type PlanDocument } from './schema';

export async function plansCollection(): Promise<Collection<PlanDocument>> {
	const db = await getDb();
	return db.collection<PlanDocument>(PLANS_COLLECTION);
}

/**
 * Creates every index the app relies on. `createIndex` is idempotent, so this
 * is safe to re-run; call it from `pnpm db:indexes` after provisioning a new
 * database.
 */
export async function ensureIndexes(): Promise<void> {
	const plans = await plansCollection();

	// Plans are read by email (see `findPlanByEmail`) and written by user ID.
	// The user ID is already `_id`, so only email needs an explicit index — and
	// it is unique because two Clerk accounts must never claim one address.
	await plans.createIndex({ email: 1 }, { unique: true, name: 'email_unique' });
}
