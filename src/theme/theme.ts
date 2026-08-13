import { createTheme, type MantineColorsTuple } from '@mantine/core';

/**
 * The "Kinetic Finance" design system (design/stitch/DESIGN.md) expressed as a
 * Mantine theme. The markdown frontmatter is the source of truth for every
 * value here — colour roles, the type scale, radii and the motion tokens.
 *
 * Motion durations/easings also exist as CSS custom properties in
 * `src/styles/app.css`; they are duplicated in `theme.other` so components that
 * animate in JS (number tweens) read the same numbers as the CSS transitions.
 */

/** Singapore Ocean Blue — the current trajectory, primary actions, active nav. */
const ocean: MantineColorsTuple = [
	'#eef5fd',
	'#dbe9fa',
	'#b6d1f4',
	'#8db7ee',
	'#6aa1e8',
	'#4a8ce1',
	'#2a78d6', // base
	'#1c62b8',
	'#12539f',
	'#00468a',
];

/** Emerald — growth, the higher savings band, completed and success states. */
const emerald: MantineColorsTuple = [
	'#e6fcf5',
	'#ccf7e8',
	'#99efd2',
	'#66e3bb',
	'#3fd3a5',
	'#26c191',
	'#1baf7a', // base
	'#0ca678',
	'#00805a',
	'#006c49',
];

/** Warm coral — the lower savings band, locked-tab pitches, critical assumptions. */
const coral: MantineColorsTuple = [
	'#fff4ef',
	'#ffe6da',
	'#ffcbb4',
	'#ffae8b',
	'#fa9165',
	'#f27b48',
	'#eb6834', // base
	'#c74e1b',
	'#a53600',
	'#812900',
];

/**
 * Deep slate ink over a barely-there warm pearl canvas. Shades 0–3 are the
 * tonal surface layers ("flat depth": canvas and card, no heavy shadows);
 * 4 is the hairline border, 6–9 carry text.
 */
const ink: MantineColorsTuple = [
	'#fbf9f8', // surface / canvas
	'#f6f3f2', // surface-container-low
	'#f0eded', // surface-container
	'#e4e2e1', // surface-container-highest
	'#e6e6e6', // hairline border
	'#c1c6d4', // outline-variant
	'#727784', // outline
	'#414752', // on-surface-variant
	'#2c3038',
	'#1b1c1c', // on-surface
];

const FONT_STACK =
	'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

export const theme = createTheme({
	fontFamily: FONT_STACK,
	fontFamilyMonospace:
		'ui-monospace, SFMono-Regular, "SF Mono", Menlo, monospace',
	colors: { ocean, emerald, coral, ink },
	primaryColor: 'ocean',
	primaryShade: 6,
	white: '#ffffff',
	black: ink[9],

	// DESIGN.md § Shapes: buttons, cards and inputs at 0.5rem; pills fully
	// rounded; checkboxes and small markers at 0.25rem.
	defaultRadius: 'md',
	radius: {
		xs: '0.25rem',
		sm: '0.375rem',
		md: '0.5rem',
		lg: '0.75rem',
		xl: '1rem',
	},

	// DESIGN.md § Typography.
	fontSizes: {
		xs: '0.75rem', // caption / label
		sm: '0.875rem', // body-base
		md: '1rem', // subheading
		lg: '1.25rem', // heading-md
		xl: '1.75rem', // headline-lg
	},
	lineHeights: {
		xs: '1.333',
		sm: '1.429',
		md: '1.5',
		lg: '1.4',
		xl: '1.286',
	},
	headings: {
		fontFamily: FONT_STACK,
		fontWeight: '700',
		sizes: {
			h1: { fontSize: '1.75rem', lineHeight: '2.25rem', fontWeight: '700' },
			h2: { fontSize: '1.25rem', lineHeight: '1.75rem', fontWeight: '700' },
			h3: { fontSize: '1rem', lineHeight: '1.5rem', fontWeight: '600' },
			h4: { fontSize: '0.875rem', lineHeight: '1.25rem', fontWeight: '600' },
		},
	},

	// DESIGN.md § Motion & Animation. Kept in sync with the CSS custom
	// properties in src/styles/app.css.
	other: {
		durInstant: 120,
		durFast: 180,
		durBase: 260,
		durSlow: 420,
		durDraw: 700,
		staggerStep: 40,
		easeOut: 'cubic-bezier(0.16, 1, 0.3, 1)',
		easeInOut: 'cubic-bezier(0.65, 0, 0.35, 1)',
		easeSpring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
		/** Chart series colours — the validated categorical palette (dataviz). */
		seriesCurrent: '#2a78d6',
		seriesLower: '#eb6834',
		seriesHigher: '#1baf7a',
	},

	components: {
		// "Flat depth": white card on the pearl canvas, hairline border, no shadow.
		Card: {
			defaultProps: { withBorder: true, radius: 'md', padding: 'md' },
		},
		Paper: {
			defaultProps: { radius: 'md' },
		},
		Button: {
			defaultProps: { radius: 'md' },
		},
		// Financial figures never jitter while they animate.
		NumberInput: {
			defaultProps: { radius: 'md' },
			styles: { input: { fontVariantNumeric: 'tabular-nums' } },
		},
		Badge: {
			defaultProps: { radius: 'xl' },
		},
		Modal: {
			defaultProps: { radius: 'lg', centered: true },
		},
	},
});
