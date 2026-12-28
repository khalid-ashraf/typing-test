import { describe, expect, test } from "vitest";
import { randomFrom } from "./random.ts";
import { type KeyPress, play } from "./run.ts";
import { fromSaved, toSaved } from "./saved.ts";
import { score, shown } from "./score.ts";
import { type } from "./testRuns.ts";

const text = "the sun rose late and the town slept";
const run = play(text, 15_000, type("the sxn<<un rose ", 700, 9000));
const { wpm } = shown(score(run));
/** What the storage gives back. */
const stored = (saved: object): Record<string, unknown> => JSON.parse(JSON.stringify(saved));

test("a saved run gives back the same text, state and score", () => {
	const loaded = fromSaved(stored(toSaved(run)), 15_000, wpm)!;
	expect(loaded.words).toEqual(run.words);
	expect(loaded.typed).toEqual(run.typed);
	expect(loaded.keys.map(({ key, time }) => [key, time + 700])).toEqual(run.keys.map(({ key, time }) => [key, time]));
	expect(score(loaded)).toEqual(score(run));
});

// Browsers give times such as 81273.80000001192. The end of a run can also be exactly at its limit.
test("rounding never spoils a sound run", () => {
	const random = randomFrom(1);
	for (let i = 0; i < 2000; i++) {
		let time = random() * 1e7;
		const keys: KeyPress[] = [];
		for (const key of text) {
			keys.push({ key, time });
			time += Math.round(random() * 9000) / 10 + (random() < 0.1 ? 1e-8 : 0);
		}
		for (const limit of [15_000, 30_000, Infinity, keys[20].time - keys[0].time]) {
			const original = play(text, limit, keys);
			const loaded = fromSaved(stored(toSaved(original)), limit, shown(score(original)).wpm);
			expect(loaded && score(loaded)).toEqual(score(original));
			expect(loaded!.typed).toEqual(original.typed);
		}
	}
});

describe("nothing comes back", () => {
	const saved = toSaved(run);
	test.each<[string, Record<string, unknown>]>([
		["an empty object", {}],
		["a list", [] as unknown as Record<string, unknown>],
		["no text", { keys: saved.keys }],
		["no keys", { text }],
		["a text that is a number", { ...saved, text: 7 }],
		["keys that are a text", { ...saved, keys: "the sun" }],
		["a key that is null", { ...saved, keys: [...saved.keys, null] }],
		["a key without a time", { ...saved, keys: [...saved.keys, ["e"]] }],
		["a time that is a text", { ...saved, keys: [...saved.keys, ["e", "9000"]] }],
		["a key that is a number", { ...saved, keys: [...saved.keys, [5, 9000]] }],
		["another text", { ...saved, text: "a different text for the same keys" }],
		["fewer keys", { ...saved, keys: saved.keys.slice(0, -5) }],
		["no key at all", { ...saved, keys: [] }],
	])("from %s", (_, broken) => {
		expect(fromSaved(stored(broken), 15_000, wpm)).toBeUndefined();
	});

	test("for another speed or another time", () => {
		expect(fromSaved(stored(saved), 15_000, wpm + 1)).toBeUndefined();
		expect(fromSaved(stored(saved), 30_000, wpm)).toBeUndefined();
	});

	test("for a run without a clock that did not reach its end", () => {
		expect(fromSaved(stored(saved), Infinity, wpm)).toBeUndefined();
	});
});
