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
 * The places in the word of the letters that were missed: replaced by another one, or skipped.
 * Matches as many typed letters as possible, so one skipped or extra letter does not turn the
 * right ones after it into misses. Until the word was left, the rest of it is not missed yet.
 */
function missedPlaces(word: string, typed: string, wasLeft: boolean) {
	const wanted = wasLeft ? word : word.slice(0, typed.length);
	// matches[i][j] is how many letters fit between the wanted ones from i and the typed ones from j.
	const matches = Array.from({ length: wanted.length + 1 }, () => Array<number>(typed.length + 1).fill(0));
	for (let i = wanted.length - 1; i >= 0; i--) {
		for (let j = typed.length - 1; j >= 0; j--) {
			matches[i][j] =
				wanted[i] === typed[j] ? matches[i + 1][j + 1] + 1 : Math.max(matches[i + 1][j], matches[i][j + 1]);
		}
	}

	const places: number[] = [];
	let i = 0;
	let j = 0;
	while (i < wanted.length && (wasLeft || j < typed.length)) {
		if (wanted[i] === typed[j]) {
			i++;
			j++;
		} else if (matches[i][j + 1] > matches[i + 1][j]) {
			j++; // An extra letter
		} else {
			if (matches[i + 1][j + 1] === matches[i][j]) j++; // Another letter in its place
			places.push(i++);
		}
	}
	return places;
}

/** The keys that were missed, the most missed first. Misses that were corrected count too, but spaces do not. */
export function missedKeys({ words, keys }: Run) {
	const counts = new Map<string, number>();
	/** For each word so far, what was typed and which missed places were counted. */
	const attempts = [{ typed: "", counted: new Set<number>() }];

	const countMisses = (wasLeft: boolean) => {
		const word = words[attempts.length - 1];
		const { typed, counted } = attempts[attempts.length - 1];
		for (const place of missedPlaces(word, typed, wasLeft)) {
			if (counted.has(place)) continue;
			counted.add(place);
			const key = word[place].toUpperCase();
			counts.set(key, (counts.get(key) ?? 0) + 1);
		}
	};

	keys.forEach(({ key }, i) => {
		const current = attempts[attempts.length - 1];
		if (key === " ") {
			countMisses(true);
			attempts.push({ typed: "", counted: new Set() });
		} else if (key !== "Backspace") {
			current.typed += key;
			if (i === keys.length - 1) countMisses(false);
		} else {
			// Count before the letters are gone. A second Backspace in a row has nothing new to count.
			if (current.typed && keys[i - 1].key !== "Backspace") countMisses(false);
			if (current.typed) current.typed = current.typed.slice(0, -1);
			else attempts.pop();
			// These places are typed again, and can be missed again.
			const { typed, counted } = attempts[attempts.length - 1];
			for (const place of counted) if (place >= typed.length) counted.delete(place);
		}
	});
	return [...counts].map(([key, count]) => ({ key, count })).sort((a, b) => b.count - a.count);
}
