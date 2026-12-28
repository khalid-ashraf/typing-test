import { describe, expect, test } from "vitest";
import { texts } from "../content/texts.ts";
import { play } from "./run.ts";
import { beatsBest, isNewBest, missedKeys, score, shown } from "./score.ts";
import { type } from "./testRuns.ts";

const MINUTE = 60_000;
const text = "the sun rose late and the town slept";
const scoreOf = (characters: string, limit = MINUTE) => score(play(text, limit, type(characters, 0, 5000)));

describe("WPM", () => {
	test("140 correct letters and spaces in 14.27 seconds are 117.7", () => {
		// 28 words of 4 letters with 27 spaces, and one more letter.
		const words = `${"word ".repeat(27)}words`;
		expect(words).toHaveLength(140);
		const run = play(words, MINUTE, type(words, 1000, 15_270));
		expect(run.complete).toBe(true);
		expect(score(run).wpm).toBeCloseTo(117.7, 1);
		expect(shown(score(run)).wpm).toBe(118);
	});

	test('"thhe sun rose" loses only the first word', () => {
		// "sun ", with its space, and "rose": 8 characters in a minute.
		expect(scoreOf("thhe sun rose").wpm).toBeCloseTo(8 / 5);
	});

	test("counts the space after a word once it was typed", () => {
		expect(scoreOf("the").wpm).toBeCloseTo(3 / 5);
		expect(scoreOf("the ").wpm).toBeCloseTo(4 / 5);
	});

	test("a half-typed last word counts only if it is right so far", () => {
		expect(scoreOf("the su").wpm).toBeCloseTo(6 / 5);
		expect(scoreOf("the sx").wpm).toBeCloseTo(4 / 5);
	});

	test("a word left too early does not count, also at the end of the text", () => {
		expect(scoreOf("th sun ").wpm).toBeCloseTo(4 / 5);
		const run = play("the sun", MINUTE, type("the su ", 0, 30_000));
		expect(run.complete).toBe(true);
		expect(score(run).wpm).toBeCloseTo((4 / 5) * 2);
	});

	test("uses exact times, also during the run", () => {
		const run = play(text, MINUTE, type("the s", 1000, 2000));
		expect(score(run, 3500).wpm).toBeCloseTo(5 / 5 / (2.5 / 60));
	});

	test("is 0 while no time has passed", () => {
		expect(score(play(text, MINUTE, []))).toMatchObject({ wpm: 0, raw: 0 });
		expect(score(play("a", MINUTE, type("a", 5, 5)))).toMatchObject({ wpm: 0, raw: 0, accuracy: 100 });
	});
});

test("raw WPM counts every letter and space, right or wrong, but not Backspace", () => {
	expect(scoreOf("thhe sun rose").raw).toBeCloseTo(13 / 5);
	expect(scoreOf("thx<e sun").raw).toBeCloseTo(8 / 5);
});

describe("accuracy", () => {
	test("50 correct letters and then no more time is 100%", () => {
		const words = "ten little letters and more of them until fifty is reached at last";
		const run = play(words, 15_000, type(words.slice(0, 50), 0, 14_000));
		expect(score(run)).toMatchObject({ presses: 50, mistakes: 0, accuracy: 100 });
	});

	test('"thx" corrected to "the" keeps one mistake', () => {
		const result = scoreOf("thx<e");
		expect(result).toMatchObject({ presses: 4, mistakes: 1, accuracy: 75, deleted: 1 });
		// The word itself is right again.
		expect(result.wpm).toBeCloseTo(3 / 5);
	});

	test("Backspace alone is not a mistake", () => {
		expect(scoreOf("the<e")).toMatchObject({ mistakes: 0, accuracy: 100, deleted: 1 });
	});

	test("a space before the end of a word is a mistake, but not one after it", () => {
		expect(scoreOf("th sun")).toMatchObject({ presses: 6, mistakes: 1 });
		// Only the "x" is wrong here, not the space after it.
		expect(scoreOf("thx sun")).toMatchObject({ presses: 7, mistakes: 1 });
	});

	test("extra letters are mistakes, and the words after them are not", () => {
		// "h" instead of "e", and then "e" where the word should have ended.
		expect(scoreOf("thhe sun rose")).toMatchObject({ presses: 13, mistakes: 2 });
	});

	test("shows 100% only without mistakes, and exact percentages as they are", () => {
		const numbers = { wpm: 0, raw: 0, presses: 0, mistakes: 0, deleted: 0 };
		expect(shown({ ...numbers, accuracy: (999 * 100) / 1000 }).accuracy).toBe(99);
		const words = `${"a ".repeat(49)}aa`;
		// 29 right out of 100.
		const run = play(words, MINUTE, type(words.slice(0, 29) + "x".repeat(71), 0, 1000));
		expect(shown(score(run)).accuracy).toBe(29);
	});
});

test("deleted letters do not include spaces", () => {
	expect(scoreOf("thx <<e").deleted).toBe(1);
});

describe("a personal best", () => {
	const result = { wpm: 60, raw: 70, accuracy: 80, presses: 100, mistakes: 20, deleted: 0 };

	test("needs at least 80% accuracy", () => {
		expect(isNewBest(result)).toBe(true);
		expect(isNewBest({ ...result, accuracy: 79.9 })).toBe(false);
	});

	test("must be higher than the last one, as shown on screen", () => {
		expect(isNewBest(result, 59)).toBe(true);
		expect(isNewBest(result, 60)).toBe(false);
		expect(isNewBest({ ...result, wpm: 60.4 }, 60)).toBe(false);
	});

	test("is never a speed that nobody can type", () => {
		// 34 words of 5 letters, all of them right.
		const long = Array(34).fill("abcde").join(" ");
		const at = (wpm: number) => play(long, Infinity, type(long, 0, (long.length / 5 / wpm) * 60_000));
		for (const [wpm, isBest] of [[998, true], [999, true], [1000, false], [1001, false], [1e6, false]] as const) {
			const result = score(at(wpm));
			expect(shown(result)).toMatchObject({ wpm, accuracy: 100 });
			expect([isNewBest(result), beatsBest(result, 90)], `${wpm}`).toEqual([isBest, isBest]);
		}
	});

	test("is only beaten if there was one", () => {
		expect(beatsBest(result)).toBe(false);
		expect(beatsBest(result, 59)).toBe(true);
		expect(beatsBest(result, 60)).toBe(false);
		expect(beatsBest({ ...result, accuracy: 79.9 }, 59)).toBe(false);
	});
});

describe("missed keys", () => {
	const missed = (characters: string) => missedKeys(play(text, MINUTE, type(characters, 0, 1000)));

	test("are the ones the text wanted, the most missed first", () => {
		expect(missed("thx sux rosx late and thx")).toEqual([
			{ key: "E", count: 3 },
			{ key: "N", count: 1 },
		]);
	});

	test("count every miss, also several in one word", () => {
		expect(missed("xhx")).toEqual([
			{ key: "T", count: 1 },
			{ key: "E", count: 1 },
		]);
		const words = "good food book moon room soon";
		const run = play(words, MINUTE, type(words.replaceAll("o", "p"), 0, 1000));
		expect(missedKeys(run)).toEqual([{ key: "O", count: 12 }]);
	});

	test("count again when a correction misses too, but not when an earlier miss is left in", () => {
		expect(missed("x<x<t")).toEqual([{ key: "T", count: 2 }]);
		expect(missed("thx < <<e sun")).toEqual([{ key: "E", count: 1 }]);
		// The "a" is skipped once. Only the "e" is typed again.
		expect(missedKeys(play("late sun", MINUTE, type("lte<e ", 0, 1000)))).toEqual([{ key: "A", count: 1 }]);
	});

	test("leave out the letters after a skipped or an extra one", () => {
		expect(missed("te sun")).toEqual([{ key: "H", count: 1 }]);
		expect(missed("the ssun roose late")).toEqual([]);
	});

	test("leave out letters that were not reached yet", () => {
		expect(missedKeys(play("then", MINUTE, type("thhe", 0, 1000)))).toEqual([]);
		expect(missedKeys(play("went", MINUTE, type("wt", 0, 1000)))).toEqual([{ key: "E", count: 1 }]);
	});

	test("include the letters skipped by an early space, but never the space itself", () => {
		expect(missed("th suns rose")).toEqual([{ key: "E", count: 1 }]);
		expect(missed("thesun ")).toEqual([]);
	});

	test.each(Object.entries(texts))("%s: a key that always fails is counted exactly", (_, list) => {
		const words = list.join(" ");
		for (const letter of "abcdefghijklmnopqrstuvwxyz") {
			const count = words.toLowerCase().split(letter).length - 1;
			const expected = count > 0 ? [{ key: letter.toUpperCase(), count }] : [];
			// Nothing appears, or another letter does.
			for (const instead of ["", "#", "e", "l", "o"].filter((other) => other !== letter)) {
				const typed = `${words.replace(new RegExp(letter, "gi"), instead)} `;
				const run = play(words, Infinity, type(typed, 0, 1000));
				expect(missedKeys(run), `"${instead}" for "${letter}"`).toEqual(expected);
			}
		}
	});

	test("do not tell capitals and small letters apart", () => {
		const run = play("To the", MINUTE, type("xo xhe", 0, 1000));
		expect(missedKeys(run)).toEqual([{ key: "T", count: 2 }]);
	});

	const missedIn = (words: string, characters: string) => missedKeys(play(words, MINUTE, type(characters, 0, 1000)));

	test("a small letter in place of a capital misses Shift, and stays a mistake", () => {
		expect(missedIn("The Deploy button at 5:20 PM", "the deploy button at 5:20 pm ")).toEqual([{ key: "Shift", count: 4 }]);
		expect(score(play("The PM", MINUTE, type("the pm", 0, 1000)))).toMatchObject({ mistakes: 3 });
		// Corrected, and missed again.
		expect(missedIn("The", "t<t<T")).toEqual([{ key: "Shift", count: 2 }]);
		// The letters after a skipped or an extra one are still found.
		expect(missedIn("Room Table", "rom ttable ")).toEqual([
			{ key: "Shift", count: 2 },
			{ key: "O", count: 1 },
		]);
	});

	test("a capital in place of a small letter misses no key, as with Caps Lock on", () => {
		expect(missedIn("the sun", "THE SUN ")).toEqual([]);
		expect(score(play("the sun", MINUTE, type("THE SUN", 0, 1000)))).toMatchObject({ mistakes: 6 });
		// With Caps Lock on, Shift gives a small letter.
		expect(missedIn("The sun", "tHE SUN ")).toEqual([{ key: "Shift", count: 1 }]);
		// A skipped or another letter still counts.
		expect(missedIn("the sun", "HE SXN ")).toEqual([
			{ key: "T", count: 1 },
			{ key: "U", count: 1 },
		]);
	});

	test("another letter in place of a capital misses the key of the letter", () => {
		expect(missedIn("The", "rhe ")).toEqual([{ key: "T", count: 1 }]);
		expect(missedIn("Did", "id ")).toEqual([{ key: "D", count: 1 }]);
	});

	test("a symbol without Shift misses the key of the symbol", () => {
		expect(missedIn("Marks! Why?", "Marks1 Why/ ")).toEqual([
			{ key: "!", count: 1 },
			{ key: "?", count: 1 },
		]);
	});
});
