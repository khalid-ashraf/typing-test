// Follows a finished run again: what it looked like at each moment, and how far it was in its text.
// Times are in milliseconds since its first letter.
import { elapsed, newRun, pressKey, type Run } from "./run.ts";

/** The finished run before its first letter. */
export const rewind = ({ words, limit }: Run) => newRun(words.join(" "), limit);

/** When the next key of a replay comes, or Infinity after the last one. */
export function nextKeyTime(replay: Run, run: Run) {
	// Every key in the list counted, so the replay has as many keys as it has played.
	const key = run.keys[replay.keys.length];
	return key ? elapsed(run, key.time) : Infinity;
}

/** The replay after all keys of the finished run up to this time. */
export function playOn(replay: Run, run: Run, time: number) {
	let current = replay;
	while (nextKeyTime(current, run) <= time) current = pressKey(current, run.keys[current.keys.length]);
	return current;
}

/**
 * How far a run is in its text, in characters: the words before the current one, with their spaces,
 * and the letters of the current one. Extra letters do not count.
 */
export function placeOf({ words, typed }: Pick<Run, "words" | "typed">) {
	const current = typed.length - 1;
	const passed = words.slice(0, current).reduce((sum, word) => sum + word.length + 1, 0);
	return passed + Math.min(typed[current].length, words[current].length);
}

/** The word and the letter at a place, also in another text. In a shorter one, it is the end of the text. */
export function letterAt(words: readonly string[], place: number) {
	let word = 0;
	let letter = place;
	while (word < words.length - 1 && letter > words[word].length) letter -= words[word++].length + 1;
	return { word, letter: Math.min(letter, words[word].length) };
}

/** From this time on, the run was at this place. There is none once it has reached the end of its text. */
export interface Move {
	time: number;
	place: number | undefined;
}

/** Every change of place in a finished run. */
export function movesOf(run: Run): Move[] {
	const moves: Move[] = [];
	let replay = rewind(run);
	for (const { key, time } of run.keys) {
		replay = pressKey(replay, { key, time });
		const place = replay.complete ? undefined : placeOf(replay);
		if (moves.length === 0 || place !== moves[moves.length - 1].place) moves.push({ time: elapsed(run, time), place });
	}
	return moves;
}
