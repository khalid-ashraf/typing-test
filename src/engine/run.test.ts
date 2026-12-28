import { describe, expect, test } from "vitest";
import { backspacesForWord, elapsed, isOver, lockedLength, newRun, play, pressKey } from "./run.ts";
import { type } from "./testRuns.ts";

const MINUTE = 60_000;
const text = "the sun rose late and the town slept";
const typed = (characters: string) => play(text, MINUTE, type(characters, 0, 5000)).typed;

describe("words", () => {
	test("Space goes to the next word", () => {
		expect(typed("the sun ")).toEqual(["the", "sun", ""]);
		expect(typed("th sun")).toEqual(["th", "sun"]);
	});

	test("extra letters stay in their word", () => {
		expect(typed("thhe sun rose")).toEqual(["thhe", "sun", "rose"]);
	});

	test("Backspace goes back into a wrong word, also over several words", () => {
		expect(typed("thx <")).toEqual(["thx"]);
		expect(typed("thx <<e sun")).toEqual(["the", "sun"]);
		expect(typed("thx sxn <<<<<")).toEqual(["thx"]);
	});

	test("Backspace does not go back into a correct word", () => {
		const run = play(text, MINUTE, type("the ", 0, 1000));
		expect(pressKey(run, { key: "Backspace", time: 1100 })).toBe(run);
	});

	test.each([
		["it's", 4, [""]],
		["it's ", 5, ["it's", ""]], // Correct, so Backspace does not go back
		["it's re-do", 5, ["it's", ""]],
		["it's re-xo ", 6, ["it's", ""]],
		["it's  ", 1, ["it's", ""]], // The skipped word had no letters
		["", 1, [""]],
	])("Backspace often enough takes back the whole word: %j", (characters, count, left) => {
		const run = play("it's re-do me", MINUTE, type(characters, 0, 1000));
		expect(backspacesForWord(run)).toBe(count);
		const keys = Array.from({ length: count }, () => ({ key: "Backspace", time: 1100 }));
		expect(keys.reduce(pressKey, run).typed).toEqual(left);
	});

	test.each([
		["", 0],
		["thx", 0],
		["the ", 4],
		["the su", 4],
		["thx su", 0],
		["the sxn rose ", 13], // The wrong word is before a correct one
		["the sun rxse lxte a", 8],
	])("Backspace cannot reach the correct words at the start: %j", (characters, length) => {
		const run = play(text, MINUTE, type(characters, 0, 1000));
		expect(lockedLength(run)).toBe(length);
		const keys = Array.from({ length: 50 }, () => ({ key: "Backspace", time: 1100 }));
		expect(keys.reduce(pressKey, run).typed.join(" ")).toHaveLength(length);
	});

	test("capitals and punctuation count", () => {
		const run = play('Say "Hi"', MINUTE, type('say "Hi"', 0, 1000));
		expect(run.typed).toEqual(["say", '"Hi"']);
		expect(run.keys.map(({ key, expected }) => key === expected)).toEqual([false, ...Array(7).fill(true)]);
	});
});

describe("the clock", () => {
	test("starts at the first letter, not at Space or Backspace", () => {
		const untouched = newRun(text, MINUTE);
		for (const key of [" ", "Backspace", "Enter", "\n"]) {
			expect(pressKey(untouched, { key, time: 500 })).toBe(untouched);
		}
		const run = play(text, MINUTE, [{ key: " ", time: 500 }, { key: "t", time: 2000 }]);
		expect(run.typed).toEqual(["t"]);
		expect(elapsed(run, 3500)).toBe(1500);
	});

	test("does not run before the first letter", () => {
		const run = newRun(text, MINUTE);
		expect(elapsed(run, 1e9)).toBe(0);
		expect(isOver(run, 1e9)).toBe(false);
	});

	test("ends the run at its limit", () => {
		const run = play(text, 15_000, [{ key: "t", time: 2000 }]);
		expect(isOver(run, 16_999)).toBe(false);
		expect(isOver(run, 17_000)).toBe(true);
		expect(elapsed(run, 1e9)).toBe(15_000);
	});

	test("ends the run at its limit for any start time", () => {
		// Browsers give times in tenths of a millisecond, and most of those cannot be stored exactly.
		for (let tenths = 170_000; tenths < 180_000; tenths++) {
			const time = tenths / 10;
			for (const limit of [15_000, 30_000, MINUTE]) {
				const run = play(text, limit, [{ key: "t", time }]);
				const later = time + 10 * MINUTE;
				expect(isOver(run, later), `from ${time}`).toBe(true);
				expect(pressKey(run, { key: "h", time: later })).toBe(run);
			}
		}
	});
});

describe("the end", () => {
	test("keys after the time is up change nothing", () => {
		const run = play(text, 15_000, type("the su", 0, 1000));
		for (const key of ["n", " ", "Backspace"]) {
			expect(pressKey(run, { key, time: 15_000 })).toBe(run);
			expect(pressKey(run, { key, time: 20_000 })).toBe(run);
		}
		expect(pressKey(run, { key: "n", time: 14_999 })).not.toBe(run);
	});

	test("the last correct letter ends the run early, and keys after it change nothing", () => {
		const run = play("the sun", MINUTE, type("the sun", 0, 3000));
		expect(run.complete).toBe(true);
		expect(isOver(run, 3000)).toBe(true);
		expect(elapsed(run, 1e9)).toBe(3000);
		for (const key of ["x", " ", "Backspace"]) expect(pressKey(run, { key, time: 3100 })).toBe(run);
	});

	test("a mistake in the last word can be corrected, or left behind with Space", () => {
		const run = play("the sun", MINUTE, type("the sux", 0, 3000));
		expect(run.complete).toBe(false);
		expect(play("the sun", MINUTE, type("the sux<n", 0, 3000)).complete).toBe(true);
		expect(pressKey(run, { key: " ", time: 3100 }).complete).toBe(true);
	});
});

describe("without a clock", () => {
	const HOUR = 60 * MINUTE;

	test("only the end of the text ends the run, and pauses count", () => {
		const keys = [...type("the ", 0, 1000), ...type("su", HOUR, HOUR + 100)];
		const run = play("the sun", Infinity, keys);
		expect(isOver(run, 5 * HOUR)).toBe(false);
		expect(elapsed(run, 5 * HOUR)).toBe(5 * HOUR);
		const finished = pressKey(run, { key: "n", time: 2 * HOUR });
		expect(isOver(finished, 2 * HOUR)).toBe(true);
		expect(elapsed(finished, Infinity)).toBe(2 * HOUR);
	});

	test("Space after a wrong last word ends it too", () => {
		expect(play("the sun", Infinity, type("the sux", 0, 1000)).complete).toBe(false);
		expect(play("the sun", Infinity, type("the sux ", 0, 1000)).complete).toBe(true);
	});
});

test("only keys that write something count", () => {
	const run = play(text, MINUTE, type("th", 0, 100));
	for (const key of ["Enter", "Shift", "Tab", "\n", "\t", "", "\u00a0", "Unidentified"]) {
		expect(pressKey(run, { key, time: 200 }), JSON.stringify(key)).toBe(run);
	}
});

test("the list of keys is enough to play the run again", () => {
	const run = play(text, MINUTE, type("thx <<e sxxn rose<<<", 0, 9000));
	expect(play(text, MINUTE, run.keys)).toEqual(run);
});
