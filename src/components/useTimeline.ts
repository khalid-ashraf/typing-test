import { useEffect, useEffectEvent } from "react";

/**
 * Plays something along with the clock, with one timer for the next change. `show` gets the
 * milliseconds since `start`, and gives back when the next change comes, or Infinity after the last
 * one. Without a start, nothing runs.
 */
export function useTimeline(start: number | undefined, show: (time: number) => number) {
	const showNow = useEffectEvent(show);
	useEffect(() => {
		if (start === undefined) return;
		let timer = 0;
		const next = () => {
			const wait = showNow(performance.now() - start) - (performance.now() - start);
			// Rounded up, because a browser cuts off fractions, and would then come too early.
			if (wait < Infinity) timer = setTimeout(next, Math.max(0, Math.ceil(wait)));
		};
		next();
		return () => clearTimeout(timer);
	}, [start]);
}
