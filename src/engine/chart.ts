import { elapsed, type Run } from "./run.ts";
import { isMistake, isPress, wordsPerMinute } from "./score.ts";

/** A point of the speed chart. */
export interface Point {
	/** Milliseconds since the start of the run. */
	time: number;
	/** Raw WPM: every letter and space counts, right or wrong. */
	raw: number;
}

const SECOND = 1000;

/**
 * The raw speed of a finished run around each whole second, and around its end. Each point covers
 * one second before it and one after it, or the part of that inside the run.
 */
export function speedPoints(run: Run): Point[] {
	const end = elapsed(run, Infinity);
	const presses = run.keys.filter(isPress).map(({ time }) => elapsed(run, time));
	const wholeSeconds = Array.from({ length: Math.ceil(end / SECOND) }, (_, second) => second * SECOND);
	return [...wholeSeconds, end].map((time) => {
		const from = Math.max(0, time - SECOND);
		const to = Math.min(end, time + SECOND);
		const count = presses.filter((press) => press >= from && press <= to).length;
		return { time, raw: wordsPerMinute(count, to - from) };
	});
}

/** The places of all mistakes on the line through the points. */
export function mistakePoints(run: Run, points: readonly Point[]): Point[] {
	return run.keys.filter(isMistake).map((press) => {
		const time = elapsed(run, press.time);
		const next = points.findIndex((point) => point.time >= time);
		const [before, after] = [points[Math.max(0, next - 1)], points[next]];
		const share = after.time > before.time ? (time - before.time) / (after.time - before.time) : 0;
		return { time, raw: before.raw + (after.raw - before.raw) * share };
	});
}
