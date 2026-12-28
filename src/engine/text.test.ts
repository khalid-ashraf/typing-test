import { describe, expect, test } from "vitest";
import { texts } from "../content/texts.ts";
import { lengthFor, pickTexts, pickWords } from "./text.ts";
import { keyName } from "./verdict.ts";

const seeds = Array.from({ length: 200 }, (_, seed) => seed);

describe("picking texts", () => {
	test("the same number gives the same texts, and other numbers give others", () => {
		const pick = (seed: number) => pickTexts(texts.office, 300, seed).join(" ");
		expect(pick(7)).toBe(pick(7));
		expect(new Set(seeds.map(pick)).size).toBe(seeds.length);
	});

	test.each(Object.keys(texts) as (keyof typeof texts)[])("%s: joins as many as a run needs", (type) => {
		for (const limit of [15_000, 30_000, 60_000]) {
			const length = lengthFor(limit);
			const picked = pickTexts(texts[type], length, 1);
			expect(picked.join(" ").length).toBeGreaterThanOrEqual(length);
			expect(picked.slice(0, -1).join(" ").length).toBeLessThan(length);
		}
	});

	test("never starts with the same one twice in a row", () => {
		for (const list of Object.values(texts)) {
			let previous: string | undefined;
			for (const seed of seeds) {
				const [first] = pickTexts(list, 1, seed, previous);
				expect(first).not.toBe(previous);
				previous = first;
			}
		}
	});

	test("every text can come first", () => {
		const firsts = new Set(Array.from({ length: 2000 }, (_, seed) => pickTexts(texts.office, 1, seed)[0]));
		expect(firsts.size).toBe(texts.office.length);
	});

	test("repeats a text only after all the others, and never right after itself", () => {
		for (const seed of seeds) {
			const picked = pickTexts(["a", "b", "c"], 17, seed);
			expect(picked).toHaveLength(9);
			for (const start of [0, 3, 6]) expect(new Set(picked.slice(start, start + 3)).size).toBe(3);
			picked.forEach((text, i) => expect(text).not.toBe(picked[i + 1]));
		}
	});
});

describe("picking a number of words", () => {
	const wordsIn = (list: readonly string[], words: number, seed: number) =>
		pickWords(list, words, seed).join(" ").split(" ").length;

	test("gives whole lines with 20 to 34 words, whichever are picked", () => {
		for (const list of [texts.office, texts.picky]) {
			const longest = Math.max(...list.map((line) => line.split(" ").length));
			expect(19 + longest).toBeLessThanOrEqual(34);
			for (const seed of seeds) {
				expect(wordsIn(list, 20, seed)).toBeGreaterThanOrEqual(20);
				expect(wordsIn(list, 20, seed)).toBeLessThanOrEqual(34);
				for (const line of pickWords(list, 20, seed)) expect(list).toContain(line);
			}
		}
	});

	test("gives exactly as many single words", () => {
		for (const seed of seeds) expect(wordsIn(texts.plain, 25, seed)).toBe(25);
	});
});

describe("the texts", () => {
	test("there are enough, and none is there twice", () => {
		expect(texts.plain.length).toBeGreaterThanOrEqual(190);
		expect(texts.office.length).toBeGreaterThanOrEqual(30);
		expect(texts.picky.length).toBeGreaterThanOrEqual(20);
		for (const list of Object.values(texts)) expect(new Set(list).size).toBe(list.length);
	});

	test("plain has no capitals or punctuation", () => {
		for (const word of texts.plain) expect(word).toMatch(/^[a-z]+$/);
	});

	test("office is in lower case, with simple punctuation", () => {
		for (const line of texts.office) expect(line).toMatch(/^[a-z][a-z ,.']*\.$/);
	});

	test("picky has a capital, punctuation and a number in every line", () => {
		for (const line of texts.picky) {
			expect(line).toMatch(/[A-Z]/);
			expect(line).toMatch(/\d/);
			expect(line).toMatch(/[.,?!:'"()-]/);
		}
	});

	test("every character is on a keyboard, and has a name for the verdict", () => {
		const all = Object.values(texts).flat().join(" ");
		expect(all).toMatch(/^[ -~]+$/);
		expect(all).not.toMatch(/ {2}/);
		for (const character of new Set(all.replace(/[a-z\d ]/gi, ""))) {
			expect(keyName(character), character).toMatch(/^[a-z ]{4,}$/);
		}
	});
});
