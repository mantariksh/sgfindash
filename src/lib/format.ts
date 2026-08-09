/** Display-layer rounding only — the model itself never rounds (§3). */

const SGD = new Intl.NumberFormat('en-SG', {
	style: 'currency',
	currency: 'SGD',
	maximumFractionDigits: 0,
});

const SGD_CENTS = new Intl.NumberFormat('en-SG', {
	style: 'currency',
	currency: 'SGD',
	minimumFractionDigits: 2,
	maximumFractionDigits: 2,
});

/** Whole dollars: "$7,859". */
export function formatMoney(value: number): string {
	if (!Number.isFinite(value)) return '—';
	return SGD.format(value);
}

/** To the cent: "$7,859.22". */
export function formatMoneyCents(value: number): string {
	if (!Number.isFinite(value)) return '—';
	return SGD_CENTS.format(value);
}

/** Axis-friendly: "$1.2M", "$450k". */
export function formatMoneyCompact(value: number): string {
	if (!Number.isFinite(value)) return '—';
	const abs = Math.abs(value);
	if (abs >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
	if (abs >= 1_000) return `$${Math.round(value / 1_000)}k`;
	return `$${Math.round(value)}`;
}

/** 0.0325 → "3.25%". */
export function formatPercent(value: number): string {
	if (!Number.isFinite(value)) return '—';
	return `${(value * 100).toLocaleString('en-SG', { maximumFractionDigits: 2 })}%`;
}
