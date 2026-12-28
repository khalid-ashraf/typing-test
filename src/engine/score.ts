import { elapsed, type LoggedKey, type Run } from "./run.ts";

/** Runs with a lower accuracy cannot become a personal best. */
const MIN_BEST_ACCURACY = 80;
/** Nobody types this fast, but text that arrives all at once, as from dictation, can. */
export const IMPOSSIBLE_WPM = 1000;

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

/** The speed in words of five characters. It is 0 while no time has passed. */
export const wordsPerMinute = (characters: number, milliseconds: number) =>
	milliseconds > 0 ? characters / 5 / (milliseconds / 60_000) : 0;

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
	const time = elapsed(run, now);
	const pressed = run.keys.filter(isPress);
	const presses = pressed.length;
	const mistakes = pressed.filter(isMistake).length;
	const letters = pressed.filter(({ key }) => key !== " ").length;
	return {
		wpm: wordsPerMinute(correctLength(run), time),
		raw: wordsPerMinute(presses, time),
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
	const { wpm } = shown(result);
	return result.accuracy >= MIN_BEST_ACCURACY && wpm > Math.round(best) && wpm < IMPOSSIBLE_WPM;
}

/** The first run ever has no best to beat, so it only becomes the best. */
export const beatsBest = (result: Score, best = 0) => best > 0 && isNewBest(result, best);

/** The key that was missed when a small letter was typed for a capital. */
const SHIFT = "Shift";

/**
 * How well a typed letter fits the wanted one. A small letter in place of its capital, or the other
 * way round, is the right key too, but the exact letter fits a little better.
 */
function fitOf(wanted: string, typed: string) {
	if (wanted === typed) return 101;
	return wanted.toLowerCase() === typed.toLowerCase() ? 100 : 0;
}

/**
 * The keys that were missed in a word, with the places of their letters: replaced by another one,
 * or skipped. Matches as many typed letters as possible, so one skipped or extra letter does not
 * turn the right ones after it into misses. Until the word was left, the rest of it is not missed yet.
 */
function missesIn(word: string, typed: string, wasLeft: boolean) {
	const wanted = wasLeft ? word : word.slice(0, typed.length);
	// fits[i][j] is how well the wanted letters from i fit the typed ones from j.
	const fits = Array.from({ length: wanted.length + 1 }, () => Array<number>(typed.length + 1).fill(0));
	for (let i = wanted.length - 1; i >= 0; i--) {
		for (let j = typed.length - 1; j >= 0; j--) {
			const fit = fitOf(wanted[i], typed[j]);
			fits[i][j] = Math.max(fits[i + 1][j], fits[i][j + 1], fit && fits[i + 1][j + 1] + fit);
		}
	}

	const misses: { place: number; key: string }[] = [];
	let i = 0;
	let j = 0;
	while (i < wanted.length && (wasLeft || j < typed.length)) {
		const fit = j < typed.length ? fitOf(wanted[i], typed[j]) : 0;
		if (fit && fits[i][j] === fits[i + 1][j + 1] + fit) {
			// A capital in place of a small letter misses no key.
			const isCapital = wanted[i] !== wanted[i].toLowerCase();
			if (isCapital && wanted[i] !== typed[j]) misses.push({ place: i, key: SHIFT });
			i++;
			j++;
		} else if (fits[i][j + 1] > fits[i + 1][j]) {
			j++; // An extra letter
		} else {
			if (fits[i + 1][j + 1] === fits[i][j]) j++; // Another letter in its place
			misses.push({ place: i, key: wanted[i].toUpperCase() });
			i++;
		}
	}
	return misses;
}

/** The keys that were missed, the most missed first, such as "R", "," or "Shift". Misses that were corrected count too, but spaces do not. */
export function missedKeys({ words, keys }: Run) {
	const counts = new Map<string, number>();
	/** For each word so far, what was typed and which missed places were counted. */
	const attempts = [{ typed: "", counted: new Set<number>() }];

	const countMisses = (wasLeft: boolean) => {
		const word = words[attempts.length - 1];
		const { typed, counted } = attempts[attempts.length - 1];
		for (const { place, key } of missesIn(word, typed, wasLeft)) {
			if (counted.has(place)) continue;
			counted.add(place);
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
