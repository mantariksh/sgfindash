import { Text, type TextProps } from '@mantine/core';
import { useAnimatedNumber } from '#/lib/motion';

/**
 * DESIGN.md signature motion 1: a figure that counts from its old value to its
 * new one, in tabular numerals so the digits never reflow, with a caret that
 * names the direction of the change — emerald up, coral down. Colour is never
 * the only signal: the caret glyph carries the same information.
 */

interface AnimatedFigureProps extends TextProps {
	value: number;
	/** Display formatter — the model itself never rounds (§3). */
	format: (value: number) => string;
	/** Show the direction caret while the value settles. */
	showCaret?: boolean;
	component?: 'span' | 'div';
}

export function AnimatedFigure({
	value,
	format,
	showCaret = false,
	...textProps
}: AnimatedFigureProps) {
	const { value: display, tweening, direction } = useAnimatedNumber(value);

	return (
		<Text
			component="span"
			className="kf-num"
			data-tweening={tweening}
			{...textProps}
		>
			{format(display)}
			{showCaret && tweening && direction && (
				<Text
					component="span"
					aria-hidden
					ml={4}
					fz="0.7em"
					c={direction === 'up' ? 'emerald.7' : 'coral.7'}
				>
					{direction === 'up' ? '▲' : '▼'}
				</Text>
			)}
		</Text>
	);
}
