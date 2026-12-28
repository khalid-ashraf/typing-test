import { describe, expect, test } from "vitest";
import { letterAt, movesOf, nextKeyTime, placeOf, playOn, rewind } from "./replay.ts";
import { type KeyPress, play } from "./run.ts";
import { score } from "./score.ts";
import { type } from "./testRuns.ts";

const text = "the sun rose late";
const placeAfter = (characters: string) => placeOf(play(text, 15_000, type(characters, 0, 5000)));

describe("the place in the text", () => {
	test("counts the words that were passed with their spaces, and the letters of the current one", () => {
		expect(placeAfter("")).toBe(0);
		expect(placeAfter("the")).toBe(3);
		expect(placeAfter("the ")).toBe(4);
		expect(placeAfter("the su")).toBe(6);
	});

	test("counts wrong letters, but not extra ones", () => {
		expect(placeAfter("xxx")).toBe(3);
		expect(placeAfter("thexxxx")).toBe(3);
		expect(placeAfter("thexxxx s")).toBe(5);
	});

	test("after a word that was left early is the next word", () => {
		expect(placeAfter("t s")).toBe(5);
	});

	test("goes back with Backspace, also into the word before", () => {
		expect(placeAfter("the su<")).toBe(5);
		expect(placeAfter("thx <")).toBe(3);
		expect(placeAfter("t <")).toBe(1);
	});

	test("is found again in another text", () => {
		const words = "on a hill".split(" ");
		const letters = [0, 1, 2, 3, 4, 5, 8, 9].map((place) => letterAt(words, place));
		expect(letters.map(({ word, letter }) => `${word}:${letter}`)).toEqual(["0:0", "0:1", "0:2", "1:0", "1:1", "2:0", "2:3", "2:4"]);
		expect(letterAt(words, 500), "in a shorter text, the end").toEqual({ word: 2, letter: 4 });
	});
});

describe("the moves of a run", () => {
	test("have the times since the first letter, and leave out what moves nothing", () => {
		// The second x is extra, and Backspace takes only that back.
		expect(movesOf(play(text, 15_000, type("thexx< s", 1000, 1700)))).toEqual([
			{ time: 0, place: 1 },
			{ time: 100, place: 2 },
			{ time: 200, place: 3 },
			{ time: 600, place: 4 },
			{ time: 700, place: 5 },
		]);
	});

	test("end with no place once the text is done, with a letter or with Space", () => {
		expect(movesOf(play("on a", 15_000, type("on a", 0, 300))).at(-1)).toEqual({ time: 300, place: undefined });
		expect(movesOf(play("on a", 15_000, type("on x ", 0, 400))).at(-1)).toEqual({ time: 400, place: undefined });
	});

	test("stay at the last place if the time ran out", () => {
		expect(movesOf(play(text, 15_000, type("the", 0, 14_000))).at(-1)).toEqual({ time: 14_000, place: 3 });
	});
});

describe("a replay", () => {
	/** Uneven times with fractions, as a browser gives them. */
	const uneven = (characters: string): KeyPress[] =>
		type(characters, 0, 0).map(({ key }, i) => ({ key, time: 1234.1 + i * 97.3 + (i % 3) * 21.7 }));

	test.each([
		["a clean run", "the sun ro", 15_000],
		["mistakes, corrections and extra letters", "thx<e sunny<< <<<<nn rxse la", 15_000],
		["a whole text", "the sun rose late", Infinity],
		["a wrong last word", "the sun rose lat ", Infinity],
		["keys after the end", "the sun rose late".repeat(20), 3000],
	])("of %s ends in the same state, with the same score", (_, characters, limit) => {
		const run = play(text, limit, uneven(characters));
		let replay = rewind(run);
		expect(replay.typed).toEqual([""]);
		let steps = 0;
		while (nextKeyTime(replay, run) < Infinity) {
			const time = nextKeyTime(replay, run);
			const next = playOn(replay, run, time);
			expect(next.keys.length, "it always goes on").toBeGreaterThan(replay.keys.length);
			// At every moment, it is what the first keys give.
			expect(next).toEqual(play(text, limit, run.keys.slice(0, next.keys.length)));
			replay = next;
			steps++;
		}
		expect(steps).toBe(run.keys.length);
		expect(replay).toEqual(run);
		expect(score(replay)).toEqual(score(run));
	});

	test("plays several keys at once when it comes late, and none too early", () => {
		const run = play(text, 15_000, type("the sun", 500, 1100));
		const start = playOn(rewind(run), run, 0);
		expect(start.typed).toEqual(["t"]);
		expect(playOn(start, run, 99).typed).toEqual(["t"]);
		expect(playOn(start, run, 450).typed).toEqual(["the", "s"]);
		expect(nextKeyTime(start, run)).toBe(100);
	});
});
