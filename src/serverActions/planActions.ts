import { clerkClient } from '@clerk/tanstack-react-start/server';
import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import {
	PlanInputsPatchSchema,
	PlanInputsSchema,
	TouchedFieldsSchema,
} from '#/db/schema';
import { authMiddleware } from '#/integrations/clerk/auth-middleware';
import {
	confirmFieldByUserId,
	ensurePlanByUserId,
	migrateLocalPlanByUserId,
	patchPlanInputsByUserId,
	setSubscribedByUserId,
} from '#/repositories/plan.repository';

/**
 * Server surface for the signed-in persistence path. Anonymous visitors never
 * reach these — their plan lives in localStorage until they create an account
 * (see src/plan/usePlan.tsx).
 */

async function primaryEmail(userId: string): Promise<string> {
	const user = await clerkClient().users.getUser(userId);
	const email =
		user.primaryEmailAddress?.emailAddress ??
		user.emailAddresses[0]?.emailAddress;
	if (!email) {
		throw new Error('Signed-in user has no email address.');
	}
	return email;
}

/** Fetches the user's plan, creating a default-seeded one on first sight. */
export const getPlanHandler = createServerFn({ method: 'GET' })
	.middleware([authMiddleware])
	.handler(async ({ context }) => {
		const email = await primaryEmail(context.userId);
		return ensurePlanByUserId(context.userId, email);
	});

export const patchPlanHandler = createServerFn({ method: 'POST' })
	.middleware([authMiddleware])
	.validator(PlanInputsPatchSchema)
	.handler(async ({ data, context }) => {
		return patchPlanInputsByUserId(context.userId, data);
	});

const ConfirmFieldSchema = z.object({
	section: z.string().min(1),
	field: z.string().min(1),
});

export const confirmFieldHandler = createServerFn({ method: 'POST' })
	.middleware([authMiddleware])
	.validator(ConfirmFieldSchema)
	.handler(async ({ data, context }) => {
		return confirmFieldByUserId(context.userId, data.section, data.field);
	});

const MigratePlanSchema = z.object({
	inputs: PlanInputsSchema,
	touched: TouchedFieldsSchema,
});

/** Adopts the device-local plan into a freshly created account (UX.md flow 2). */
export const migratePlanHandler = createServerFn({ method: 'POST' })
	.middleware([authMiddleware])
	.validator(MigratePlanSchema)
	.handler(async ({ data, context }) => {
		const email = await primaryEmail(context.userId);
		await ensurePlanByUserId(context.userId, email);
		return migrateLocalPlanByUserId(context.userId, data.inputs, data.touched);
	});

/**
 * Test-mode "subscription": flips the paid flag with no payment step, so the
 * locked-tab UX can be exercised end to end. Real billing is out of scope.
 */
export const subscribeHandler = createServerFn({ method: 'POST' })
	.middleware([authMiddleware])
	.handler(async ({ context }) => {
		return setSubscribedByUserId(context.userId);
	});
