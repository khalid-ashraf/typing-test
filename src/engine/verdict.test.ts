import { describe, expect, test } from "vitest";
import { verdicts } from "../content/verdicts.ts";
import { randomFrom } from "./random.ts";
import { type KeyPress, play } from "./run.ts";
import { missedKeys, score, shown } from "./score.ts";
import { type } from "./testRuns.ts";
import { judge, type VerdictCase } from "./verdict.ts";

const LIMIT = 15_000;
const text = "we moved the logo two pixels and it took a whole committee to agree on where it should go next ".repeat(4).trim();

/** Types the text at a steady speed until the time is up. */
const steady = (wpm: number) => type(text.slice(0, Math.round((wpm * 5) / 4)), 0, LIMIT - 1);
/** The same, with a wrong key in place of every letter that `isWrong` picks. */
const sloppy = (wpm: number, isWrong: (letter: string, i: number) => boolean) =>
	steady(wpm).map((press, i) => (press.key !== " " && isWrong(press.key, i) ? { ...press, key: "#" } : press));

const examples: Record<VerdictCase, { keys: KeyPress[]; best?: number }> = {
	hardlyTyped: { keys: type("we moved", 0, 2000) },
	newBest: { keys: steady(80), best: 75 },
	badKey: { keys: sloppy(60, (letter) => letter === "o") },
	corrections: { keys: type("we mobe<<ved thr<e lohi<<go tqo<<wo pucels<<<<<ixels ", 0, LIMIT - 1) },
	fastWrong: { keys: sloppy(90, (_, i) => i % 7 === 3) },
	fastAccurate: { keys: steady(80), best: 95 },
	slowedDown: { keys: [...type(text.slice(0, 40), 0, 9500), ...type(text.slice(40, 45), 10_500, 14_500)] },
	careful: { keys: steady(30) },
	average: { keys: steady(52) },
	other: { keys: steady(62) },
};
const seeds = Array.from({ length: 30 }, (_, seed) => seed);

test.each(Object.entries(examples))("the case %s can be reached, with every line", (name, { keys, best }) => {
	const run = play(text, LIMIT, keys);
	const said = seeds.map((seed) => judge(run, seed, best));
	expect(new Set(said.map((verdict) => verdict.case))).toEqual(new Set([name]));
	expect(new Set(said.map(({ line }) => line)).size).toBe(verdicts[name as VerdictCase].length);

	// Every number in a line is real.
	const result = score(run);
	const [worst] = missedKeys(run);
	const real = [...Object.values(shown(result)), result.mistakes, result.deleted, best, worst?.count, 52].map(String);
	for (const { line } of said) {
		expect(line).not.toMatch(/[{}]|undefined|NaN/);
		for (const number of line.match(/\d+/g) ?? []) expect(real, line).toContain(number);
	}
});

test("every case has three lines, and no two lines are the same", () => {
	expect(Object.keys(examples)).toEqual(Object.keys(verdicts));
	const lines = Object.values(verdicts).flat();
	for (const list of Object.values(verdicts)) expect(list).toHaveLength(3);
	expect(new Set(lines).size).toBe(lines.length);
});

test("the same number gives the same line", () => {
	const run = play(text, LIMIT, steady(52));
	expect(judge(run, 4)).toEqual(judge(run, 4));
});

describe("the limits between the cases", () => {
	const caseOf = (keys: KeyPress[], best?: number) => judge(play(text, LIMIT, keys), 1, best).case;

	test("hardly typed ends at 10 letters", () => {
		expect(caseOf(type("we moved t", 0, 14_000))).not.toBe("hardlyTyped");
		expect(caseOf(type("we moved ", 0, 14_000))).toBe("hardlyTyped");
	});

	test("average is 48 to 56 WPM, careful is below it, and fast starts at 70", () => {
		expect(caseOf(steady(47.2))).toBe("careful");
		expect(caseOf(steady(48))).toBe("average");
		expect(caseOf(steady(56))).toBe("average");
		expect(caseOf(steady(57))).toBe("other");
		expect(caseOf(steady(69))).toBe("other");
		expect(caseOf(steady(70))).toBe("fastAccurate");
	});

	test("a first run and a run with too many mistakes are no new best", () => {
		expect(caseOf(steady(80))).toBe("fastAccurate");
		expect(caseOf(sloppy(90, (_, i) => i % 3 === 0), 5)).toBe("fastWrong");
	});

	test("one bad key is 3 misses, and half of all missed keys", () => {
		const missing = (places: number[]) => caseOf(sloppy(60, (_, i) => places.includes(i)));
		const o = [4, 14, 16];
		expect(missing(o.slice(1))).not.toBe("badKey");
		expect(missing(o)).toBe("badKey");
		// Three other keys, and then a fourth.
		expect(missing([...o, 0, 1, 3])).toBe("badKey");
		expect(missing([...o, 0, 1, 3, 5])).not.toBe("badKey");
	});

	/** `presses` letters and spaces, with extra ones after the first word, which miss no key. */
	const withExtras = (presses: number, extras: number, after = "") =>
		caseOf(type(`we${"#".repeat(extras)}${after}${text.slice(2, presses - extras)}`, 0, LIMIT - 1));

	test("many corrections are 8 deleted letters, and 15% of everything typed", () => {
		const deleting = (presses: number, deleted: number) => withExtras(presses, deleted, "<".repeat(deleted));
		expect(deleting(40, 7)).toBe("other");
		expect(deleting(40, 8)).toBe("corrections");
		expect(deleting(60, 9)).toBe("corrections");
		expect(deleting(61, 9)).toBe("other");
	});

	test("fast is accurate from 95%, and has many mistakes below 90%", () => {
		expect(withExtras(100, 5)).toBe("fastAccurate");
		expect(withExtras(100, 6)).toBe("other");
		expect(withExtras(100, 10)).toBe("other");
		expect(withExtras(100, 11)).toBe("fastWrong");
	});

	test("slowing down is less than 60% of the speed before", () => {
		const ending = (late: number) =>
			caseOf([...type(text.slice(0, 40), 0, 9500), ...type(text.slice(40, 40 + late), 10_500, 14_500)]);
		// 40 in the first ten seconds are 20 in five, and 60% of those are 12.
		expect(ending(11)).toBe("slowedDown");
		expect(ending(12)).toBe("careful");
	});

	test("one mistake is enough to not be careful", () => {
		expect(caseOf(sloppy(30, (_, i) => i === 5))).toBe("other");
	});

	test("every miss of the bad key counts", () => {
		const words = "good food book moon room soon";
		const run = play(words, LIMIT, type(words.replaceAll("o", "p"), 0, 14_000));
		const lines = seeds.map((seed) => judge(run, seed).line);
		expect(lines).toContain("You missed the O key 12 times. It took it personally.");
	});

	test("the bad key is Shift after small letters in place of capitals", () => {
		const words = "The Lift Holds Eight People";
		const run = play(words, LIMIT, type(words.toLowerCase(), 0, 14_000));
		const lines = seeds.map((seed) => judge(run, seed).line);
		expect(lines).toContain("You missed the Shift key 5 times. It took it personally.");
	});

	test("the bad key has a readable name", () => {
		const commas = "a, a, a, a, a, a, a,";
		const run = play(commas, LIMIT, type(commas.replaceAll(",", "."), 0, 14_000));
		const lines = seeds.map((seed) => judge(run, seed).line);
		expect(lines.every((line) => line.includes("The comma key") || line.includes("the comma key"))).toBe(true);
	});
});

describe("without a clock", () => {
	const caseOf = (keys: KeyPress[], best?: number) => judge(play(text, Infinity, keys), 1, best).case;
	/** Types the whole text at a steady speed. */
	const whole = (wpm: number) => type(text, 0, (text.length / 5 / wpm) * 60_000);

	test("no verdict is about being slow", () => {
		expect(caseOf(whole(30))).toBe("other");
		expect(caseOf(whole(52))).toBe("average");
		// A long pause before the last letters.
		const cut = text.length - 5;
		const seconds = (cut / 5 / 80) * 60_000;
		expect(caseOf([...type(text.slice(0, cut), 0, seconds), ...type(text.slice(cut), seconds * 3, seconds * 3 + 900)])).toBe("other");
	});

	test("all other cases are the same as with one", () => {
		for (const [name, { best }] of Object.entries(examples)) {
			if (["slowedDown", "careful", "hardlyTyped"].includes(name)) continue;
			// The same keys, for a text that ends where they end.
			const { keys } = examples[name as VerdictCase];
			const typed = play(text, LIMIT, keys).typed.length;
			const short = text.split(" ").slice(0, typed).join(" ");
			const run = play(short, Infinity, [...keys, { key: " ", time: keys[keys.length - 1].time }]);
			expect(run.complete, name).toBe(true);
			expect(judge(run, 1, best).case, name).toBe(name);
		}
	});
});

test("no input leaves the judge without a line", () => {
	const random = randomFrom(1);
	const letters = [...new Set(text), ...Array<string>(15).fill("Backspace"), "#", "Enter", "R"];
	const seen = new Set<string>();
	for (let i = 0; i < 3000; i++) {
		// From careful typing to hitting random keys, at any speed, with and without a limit.
		const chaos = random() ** 2;
		const gap = random() * 600;
		let time = 0;
		const keys = Array.from({ length: Math.floor(random() * 120) }, (_, at) => {
			time += random() * 2 * gap;
			return { time, key: random() < chaos ? letters[Math.floor(random() * letters.length)] : text[at] };
		});
		const run = play(random() < 0.5 ? text : text.slice(0, 60), random() < 0.2 ? Infinity : LIMIT, keys);
		const { case: name, line } = judge(run, i, random() < 0.5 ? undefined : random() * 60);
		seen.add(name);
		expect(line).toMatch(/^\S.+[.]$/);
		expect(line).not.toMatch(/[{}]|undefined|NaN|Infinity/);
	}
	expect(seen).toEqual(new Set(Object.keys(verdicts)));
	expect(judge(play(text, LIMIT, []), 1).case).toBe("hardlyTyped");
});
