import { useReducedMotion } from '@mantine/hooks';
import { useEffect, useRef, useState } from 'react';

/**
 * The value tween — DESIGN.md's hero motion. Any money, age or percentage that
 * changes counts from its old value to its new one over `--dur-slow`, so the
 * user sees the edit *cause* the answer to move rather than finding a different
 * number where the old one was.
 *
 * `prefers-reduced-motion` snaps to the final value instead, matching the CSS
 * collapse in src/styles/app.css.
 */

const DUR_SLOW = 420;

export interface TweenedNumber {
	/** The value to render this frame. */
	value: number;
	/** True while the tween is running — drives the colour pulse. */
	tweening: boolean;
	/** Direction of the change that started the current tween. */
	direction: 'up' | 'down' | null;
}

export function useAnimatedNumber(
	target: number,
	duration = DUR_SLOW,
): TweenedNumber {
	const reduced = useReducedMotion();
	const [display, setDisplay] = useState(target);
	const [tweening, setTweening] = useState(false);
	const [direction, setDirection] = useState<'up' | 'down' | null>(null);

	// The tween starts from wherever the display currently sits; a ref keeps the
	// effect keyed on `target` alone so it restarts only when that moves.
	const displayRef = useRef(display);
	displayRef.current = display;
	const frameRef = useRef<number | null>(null);

	useEffect(() => {
		const from = displayRef.current;
		if (from === target) return;

		// Non-finite endpoints have no midpoint to interpolate through: the plan
		// is momentarily unsolvable, so snap rather than animate toward NaN.
		if (!Number.isFinite(target) || !Number.isFinite(from) || reduced) {
			setDisplay(target);
			setTweening(false);
			setDirection(null);
			return;
		}

		setDirection(target > from ? 'up' : 'down');
		setTweening(true);
		const start = performance.now();

		const step = (now: number) => {
			const t = Math.min(1, (now - start) / duration);
			const eased = 1 - (1 - t) ** 3;
			setDisplay(from + (target - from) * eased);
			if (t < 1) {
				frameRef.current = requestAnimationFrame(step);
			} else {
				setTweening(false);
			}
		};
		frameRef.current = requestAnimationFrame(step);

		return () => {
			if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
		};
	}, [target, duration, reduced]);

	return { value: display, tweening, direction };
}

/** Re-exported so components animating in JS share one reduced-motion source. */
export { useReducedMotion };
