import type { KeyPress } from "./run.ts";

/** Presses the characters one by one, evenly spread from `start` to `end`. "<" is Backspace. */
export function type(characters: string, start: number, end: number): KeyPress[] {
	const keys = [...characters];
	const gap = keys.length > 1 ? (end - start) / (keys.length - 1) : 0;
	return keys.map((key, i) => ({ key: key === "<" ? "Backspace" : key, time: start + i * gap }));
}
