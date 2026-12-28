import { type KeyPress, play, type Run } from "./run.ts";
import { score, shown } from "./score.ts";

/** A finished run in a form that can be stored. */
export interface SavedRun {
	text: string;
	/** Each key, with the milliseconds since the first one. */
	keys: [key: string, time: number][];
}

/**
 * The times are not rounded: the score is worked out from exactly these differences, so the saved run
 * always gives the same one.
 */
export const toSaved = ({ words, keys }: Run): SavedRun => ({
	text: words.join(" "),
	keys: keys.map(({ key, time }) => [key, time - keys[0].time]),
});

/** The run that was saved, or undefined if it is damaged or does not give this speed, as shown on screen. */
export function fromSaved({ text, keys }: Record<string, unknown>, limit: number, wpm: number): Run | undefined {
	if (typeof text !== "string" || !Array.isArray(keys)) return undefined;
	const presses: KeyPress[] = [];
	for (const entry of keys as unknown[]) {
		if (!Array.isArray(entry)) return undefined;
		const [key, time] = entry as unknown[];
		if (typeof key !== "string" || typeof time !== "number") return undefined;
		presses.push({ key, time });
	}
	const run = play(text, limit, presses);
	return shown(score(run)).wpm === wpm ? run : undefined;
}
