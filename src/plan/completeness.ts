import type { PlanInputs, TouchedFields } from '#/db/schema';
import {
	FIELDS,
	type FieldDef,
	fieldValue,
	isTouched,
	type TabDef,
	tabDef,
	touchedAt,
} from './fields';

/**
 * Plan completeness (UX.md): how much of the plan is real user data vs seeded
 * defaults. Deliberately *not* called confidence — a fully documented plan can
 * still be a plan to run out of money. The checklist is the actionable part;
 * the number alone isn't.
 */

/** A touched field older than this gets a "still correct?" confirm prompt. */
export const STALE_AFTER_DAYS = 90;

export interface ChecklistItem {
	def: FieldDef;
	tab: TabDef;
	/** True when the field lives behind the paywall — shown as "unlock to add". */
	locked: boolean;
}

export interface StaleItem {
	def: FieldDef;
	value: number;
	lastConfirmed: Date;
}

export interface Completeness {
	/** 0–100, share of inputs that are real user data. */
	percent: number;
	totalFields: number;
	touchedFields: number;
	/** Untouched fields, in tab order — the "what's missing" checklist. */
	missing: ChecklistItem[];
	/** Touched fields whose last edit/confirm is older than STALE_AFTER_DAYS. */
	stale: StaleItem[];
}

export function computeCompleteness(
	inputs: PlanInputs,
	touched: TouchedFields,
	subscribed: boolean,
	now: Date = new Date(),
): Completeness {
	const missing: ChecklistItem[] = [];
	const stale: StaleItem[] = [];
	let touchedCount = 0;

	const staleCutoff = now.getTime() - STALE_AFTER_DAYS * 24 * 60 * 60 * 1000;

	for (const def of FIELDS) {
		const tab = tabDef(def.tab);
		if (isTouched(touched, def)) {
			touchedCount++;
			const confirmed = touchedAt(touched, def);
			if (confirmed && confirmed.getTime() < staleCutoff) {
				stale.push({
					def,
					value: fieldValue(inputs, def),
					lastConfirmed: confirmed,
				});
			}
		} else {
			missing.push({ def, tab, locked: !tab.free && !subscribed });
		}
	}

	return {
		percent: Math.round((touchedCount / FIELDS.length) * 100),
		totalFields: FIELDS.length,
		touchedFields: touchedCount,
		missing,
		stale,
	};
}
