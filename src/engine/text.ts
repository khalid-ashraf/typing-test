import { randomFrom } from "./random.ts";

/** Enough text for this speed. Someone even faster reaches the end, and the run stops there. */
const MAX_WPM = 200;

/** How many characters a run needs. The limit is in milliseconds. */
export const lengthFor = (limit: number) => (limit / 60_000) * MAX_WPM * 5;

/**
 * Picks texts at random until there are enough. The same seed gives the same texts. None repeats
 * before all were used, and the first one is never `previous`, the first text of the run before.
 */
function pick(texts: readonly string[], isEnough: (joined: string) => boolean, seed: number, previous?: string) {
	const random = randomFrom(seed);
	const picked: string[] = [];
	let deck: string[] = [];
	while (picked.length === 0 || !isEnough(picked.join(" "))) {
		if (deck.length === 0) deck = [...texts];
		const last = picked.length > 0 ? picked[picked.length - 1] : previous;
		// Only the first card of a deck can be the same as the last one.
		const choices = deck.length > 1 ? deck.filter((text) => text !== last) : deck;
		const text = choices[Math.floor(random() * choices.length)];
		picked.push(text);
		deck.splice(deck.indexOf(text), 1);
	}
	return picked;
}

/** Texts with at least `length` characters, joined by spaces. */
export const pickTexts = (texts: readonly string[], length: number, seed: number, previous?: string) =>
	pick(texts, (joined) => joined.length >= length, seed, previous);

/** Texts with at least this many words. The last one is never cut off. */
export const pickWords = (texts: readonly string[], words: number, seed: number, previous?: string) =>
	pick(texts, (joined) => joined.split(" ").length >= words, seed, previous);
