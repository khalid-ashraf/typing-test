import { elapsed, type LoggedKey, type Run } from "./run.ts";

/** Runs with a lower accuracy cannot become a personal best. */
const MIN_BEST_ACCURACY = 80;

/** Exact numbers, except for the counts. Use `shown` for the ones on screen. */
export interface Score {
	/** Letters and spaces of correct words, in words of five, per minute. */
	wpm: number;
	/** Everything typed, right or wrong, in words of five, per minute. */
	raw: number;
	/** Correct presses out of all presses, in percent. */
	accuracy: number;
	/** Letters and spaces pressed, without Backspace. */
	presses: number;
	/** Presses that were wrong, even if they were corrected later. */
	mistakes: number;
	/** Letters taken back with Backspace. */
	deleted: number;
}

export const isPress = ({ key }: LoggedKey) => key !== "Backspace";
export const isMistake = (press: LoggedKey) => isPress(press) && press.key !== press.expected;

/** Letters of correct words, plus the space after each. */
function correctLength({ words, typed, complete }: Run) {
	return typed.reduce((sum, letters, i) => {
		const isCurrent = i === typed.length - 1;
		if (letters === words[i]) return sum + letters.length + (isCurrent ? 0 : 1);
		// A half-typed last word counts if it is right so far, unless Space already ended it.
		return isCurrent && !complete && words[i].startsWith(letters) ? sum + letters.length : sum;
	}, 0);
}

/** The score at a moment in time, or at the end of the run. */
export function score(run: Run, now = Infinity): Score {
	const minutes = elapsed(run, now) / 60_000;
	const wordsPerMinute = (characters: number) => (minutes > 0 ? characters / 5 / minutes : 0);

	const pressed = run.keys.filter(isPress);
	const presses = pressed.length;
	const mistakes = pressed.filter(isMistake).length;
	const letters = pressed.filter(({ key }) => key !== " ").length;
	return {
		wpm: wordsPerMinute(correctLength(run)),
		raw: wordsPerMinute(presses),
		// Multiplied first, because 0.29 * 100 is a little less than 29.
		accuracy: presses > 0 ? ((presses - mistakes) * 100) / presses : 100,
		presses,
		mistakes,
		deleted: letters - run.typed.join("").length,
	};
}

/** The whole numbers to show. Accuracy is rounded down, so 100% always means no mistakes. */
export function shown({ wpm, raw, accuracy }: Score) {
	return { wpm: Math.round(wpm), raw: Math.round(raw), accuracy: Math.floor(accuracy) };
}

/** Compares the numbers people see, so a new best is never the same number as the old one. */
export function isNewBest(result: Score, best = 0) {
	return result.accuracy >= MIN_BEST_ACCURACY && shown(result).wpm > Math.round(best);
}

/**
 * The keys that were missed, the most missed first. After a wrong letter, the rest of the word
 * is often shifted by one, so only the first mistake in a word counts. Spaces do not count.
 */
export function missedKeys({ keys }: Run) {
	const counts = new Map<string, number>();
	for (const press of keys) {
		if (!isMistake(press) || !press.onTrack || press.key === " " || press.expected === " ") continue;
		const key = press.expected.toUpperCase();
		counts.set(key, (counts.get(key) ?? 0) + 1);
	}
	return [...counts].map(([key, count]) => ({ key, count })).sort((a, b) => b.count - a.count);
}
