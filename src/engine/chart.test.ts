import { describe, expect, test } from "vitest";
import { mistakePoints, speedPoints } from "./chart.ts";
import { type KeyPress, play } from "./run.ts";
import { score } from "./score.ts";
import { type } from "./testRuns.ts";

const LIMIT = 15_000;
const text = "the sun rose late and the town slept while the river went on ".repeat(5).trim();

/** Presses the start of the text, one letter at each of these times. */
const at = (...times: number[]): KeyPress[] => times.map((time, i) => ({ key: text[i], time }));
const speeds = (keys: KeyPress[], words = text) => speedPoints(play(words, LIMIT, keys));

describe("the speed over the run", () => {
	test("has a point at each whole second, and the last one at the end", () => {
		const points = speeds(at(500, 700));
		expect(points.map(({ time }) => time)).toEqual(Array.from({ length: 16 }, (_, second) => second * 1000));
	});

	test("counts the presses from a second before to a second after each point", () => {
		const points = speeds(at(0, 100, 900, 1500, 2100, 2200, 14_500));
		// Three in the first second, which are 0.6 words in 1/60 minute.
		expect(points[0].raw).toBeCloseTo(36);
		// Four in the first two seconds, five from 1 to 3, and so on.
		expect(points[1].raw).toBeCloseTo(24);
		expect(points[2].raw).toBeCloseTo(18);
		expect(points[3].raw).toBeCloseTo(12);
		expect(points[4].raw).toBe(0);
		expect(points[14].raw).toBeCloseTo(6);
		// Only the last second is inside the run.
		expect(points[15].raw).toBeCloseTo(12);
	});

	test("stays the same at a steady speed, also at both ends", () => {
		// Ten a second, in the middle of each tenth: 120 WPM.
		const points = speeds(at(0, ...Array.from({ length: 149 }, (_, i) => 100 * i + 150)));
		for (const { time, raw } of points) expect(Math.abs(raw - 120), `at ${time}`).toBeLessThanOrEqual(12);
	});

	test("counts wrong letters too, but not Backspace", () => {
		expect(speeds(type("thx<e", 0, 800))[0].raw).toBeCloseTo((4 / 5) * 60);
	});

	test("ends with the text, also between two seconds", () => {
		const points = speeds(type("the sun", 1000, 3400), "the sun");
		expect(points.map(({ time }) => time)).toEqual([0, 1000, 2000, 2400]);
		// The letters come every 0.4 seconds, so the last three are in the last second.
		expect(points[3].raw).toBeCloseTo((3 / 5) * 60);
	});

	test("one letter in the whole run", () => {
		const points = speeds(at(123.4));
		expect(points).toHaveLength(16);
		expect(points[0].raw).toBeCloseTo(12);
		expect(points[1].raw).toBeCloseTo(6);
		expect(points.slice(2).every(({ raw }) => raw === 0)).toBe(true);
	});

	test("a run that ends at once has one point, at 0 WPM", () => {
		expect(speeds(at(50), "t")).toEqual([{ time: 0, raw: 0 }]);
		expect(speeds(type("the", 50, 50), "the")).toEqual([{ time: 0, raw: 0 }]);
	});
});

describe("the mistakes", () => {
	const marks = (keys: KeyPress[], words = text) => {
		const run = play(words, LIMIT, keys);
		return { run, points: speedPoints(run), mistakes: mistakePoints(run, speedPoints(run)) };
	};

	test("are the ones that the accuracy counts, at their times", () => {
		// A wrong letter that is corrected, an extra one, and a space that comes too early.
		const { run, mistakes } = marks(type("thx<ee s", 1000, 8000));
		expect(mistakes.map(({ time }) => time)).toEqual([2000, 5000]);
		expect(mistakes).toHaveLength(score(run).mistakes);
		expect(marks(type("th sun", 0, 5000)).mistakes.map(({ time }) => time)).toEqual([2000]);
		expect(marks(type("the sun", 0, 5000)).mistakes).toEqual([]);
	});

	test("are on the line between two points", () => {
		const { points, mistakes } = marks([...at(0, 200, 400), { key: "#", time: 1250 }]);
		expect(mistakes).toEqual([{ time: 1250, raw: expect.closeTo(points[1].raw * 0.75 + points[2].raw * 0.25) }]);
		expect(points[1].raw).not.toBeCloseTo(points[2].raw);
	});

	test("the first and the last press can be mistakes too", () => {
		const both = marks([{ key: "#", time: 700 }, { key: " ", time: 3100 }], "the");
		expect(both.mistakes).toEqual([both.points[0], both.points[both.points.length - 1]]);
		// All at the same moment.
		expect(marks(type("xx ", 9, 9), "the").mistakes).toEqual(Array(3).fill({ time: 0, raw: 0 }));
	});
});

test("no run gives a point that is not a number", () => {
	// Below zero, the time stamps go back a little, as they can between a key and dictated text.
	for (const gap of [-0.1, 0, 0.001, 0.1, 7, 333.3, 1000, 4000]) {
		for (const length of [1, 2, 9, 60, text.length]) {
			const run = play(text.slice(0, length), LIMIT, type(`${text.slice(0, length - 1)}# `, 100, 100 + gap * length));
			const points = speedPoints(run);
			for (const { time, raw } of [...points, ...mistakePoints(run, points)]) {
				const isFine = Number.isFinite(time) && Number.isFinite(raw) && time >= 0 && raw >= 0;
				expect(isFine, `${length} letters, ${gap} ms apart: ${raw} at ${time}`).toBe(true);
			}
			expect(points.map(({ time }) => time)).toEqual([...new Set(points.map(({ time }) => time))].sort((a, b) => a - b));
		}
	}
});
