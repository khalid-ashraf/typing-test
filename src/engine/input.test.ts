import { describe, expect, test } from "vitest";
import { keysBetween, toPlain } from "./input.ts";
import { lockedLength, newRun, play, pressKey, type Run } from "./run.ts";
import { type } from "./testRuns.ts";

/** Backspaces are shown as "<". */
const between = (before: string, after: string, locked?: number) =>
	keysBetween(before, after, locked).map((key) => (key === "Backspace" ? "<" : key)).join("");

describe("what changed in the field", () => {
	test.each([
		["one letter", "th", "the", "e"],
		["a whole word", "the ", "the quick", "quick"],
		["a whole word with its space", "the", "the quick ", " quick "],
		["Backspace", "the", "th", "<"],
		["a word taken back at once", "the qui", "the ", "<<<"],
		["a word that is replaced", "the quack", "the quick", "<<<ick"],
		["a word and its space that are replaced", "teh ", "the ", "<<<he "],
		["a full stop for two spaces", "end ", "end. ", "<. "],
		["nothing", "the", "the", ""],
	])("%s", (_, before, after, keys) => {
		expect(between(before, after)).toBe(keys);
	});

	test("an earlier word that is replaced is typed again from there, as by hand", () => {
		expect(between("teh cat", "the cat")).toBe("<<<<<<he cat");
	});
});

describe("words that are done", () => {
	const locked = "the ".length;
	test.each([
		["cannot be replaced", "the qui", "thy qui", ""],
		["cannot be deleted", "the qui", "qui", ""],
		["cannot be deleted when nothing comes after them", "the ", "the", ""],
		["stay when everything is replaced", "the qui", "x", "<<<x"],
		["stay when everything is deleted", "the qui", "", "<<<"],
		["stay when they are replaced together with the word after them", "the qui", "then quick", "ck"],
	])("%s", (_, before, after, keys) => {
		expect(between(before, after, locked)).toBe(keys);
	});

	test("letters that land between them are typed at the end", () => {
		expect(between("the qui", "xthe qui", locked)).toBe("x");
		expect(between("the ", "the. ", locked)).toBe(".");
	});
});

test("the quotes and dashes of a phone are the plain ones, and nothing else changes", () => {
	expect(toPlain("‘it’s’ “so” „so“ «so» a–b—c‑d−e")).toBe("'it's' \"so\" \"so\" \"so\" a-b-c-d-e");
	const keyboard = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join("");
	expect(toPlain(keyboard + "é…€")).toBe(keyboard + "é…€");
	expect(toPlain("a😀b\u{1F468}\u200D\u{1F469}c\t")).toBe("abc");
});

/** What the game does with the field: it reads the change, and shows what the keys led to. */
function change(run: Run, after: string, time = 2000) {
	const before = run.typed.join(" ");
	return keysBetween(before, after, lockedLength(run)).map((key) => ({ key, time })).reduce(pressKey, run);
}

test("whatever a keyboard puts in the field, the next letter goes to the end", () => {
	const text = "the quick brown fox";
	const states = ["t", "the ", "the qu", "thx quick b", "the quik brown f", "xx yy zz", "the  brown"];
	const parts = ["", "the", "The ", "quick", " ", "  ", "x", ". ", "brown fox"];
	for (const state of states) {
		const run = play(text, Infinity, type(state, 0, 1000));
		expect(run.typed.join(" ")).toBe(state);
		for (let from = 0; from <= state.length; from++) {
			for (let to = from; to <= state.length; to++) {
				for (const part of parts) {
					const after = state.slice(0, from) + part + state.slice(to);
					const next = change(run, after);
					const what = `"${state}" to "${after}": "${next.typed.join(" ")}"`;
					// What stands there counts, unless words that are done would change.
					const isReachable = after.startsWith(state.slice(0, lockedLength(run)));
					if (isReachable && !next.complete && !/ $/.test(after) && !after.startsWith(" ")) {
						expect(next.typed.join(" "), what).toBe(after);
					}
					expect(next.typed.join(" ").startsWith(state.slice(0, lockedLength(run))), what).toBe(true);
				}
			}
		}
	}
});

test("mistakes that a keyboard corrects stay mistakes", () => {
	const run = change(change(newRun("the end", Infinity), "teh", 0), "the", 500);
	expect(run.typed).toEqual(["the"]);
	expect(run.keys.filter(({ key, expected }) => key !== "Backspace" && key !== expected)).toHaveLength(2);
});
