// What the browser remembers between visits. Storage can be blocked, full, or hold anything,
// so everything is checked when it is read, and the game also works without it.
import { texts, type TextType } from "./content/texts.ts";
import { IMPOSSIBLE_WPM } from "./engine/score.ts";

/** In place of the seconds, for a run that ends only at the end of its text. */
export const NO_CLOCK = 0;
export const times = [15, 30, 60, NO_CLOCK] as const;
export const textTypes = Object.keys(texts) as TextType[];

export interface Options {
	/** How long a run lasts, or NO_CLOCK. */
	seconds: (typeof times)[number];
	type: TextType;
}

/** The best WPM for each combination of options. */
export type Bests = Record<string, number>;

const OPTIONS = "typing-test:options";
const BESTS = "typing-test:bests";

function read(name: string): Record<string, unknown> {
	try {
		return Object(JSON.parse(localStorage.getItem(name) ?? "{}"));
	} catch {
		return {};
	}
}

function write(name: string, value: object) {
	try {
		localStorage.setItem(name, JSON.stringify(value));
	} catch {
		// Only this visit remembers it then.
	}
}

export function readOptions(): Options {
	const { seconds, type } = read(OPTIONS);
	return {
		seconds: times.find((time) => time === seconds) ?? 15,
		type: textTypes.find((name) => name === type) ?? "office",
	};
}

export const timeName = (seconds: Options["seconds"]) => (seconds === NO_CLOCK ? "No clock" : `${seconds}s`);

export const saveOptions = (options: Options) => write(OPTIONS, options);

/** The name of one combination in the list of bests. */
export const bestKey = ({ seconds, type }: Options) => `${seconds}-${type}`;

const isWpm = (value: unknown) => Number.isInteger(value) && Number(value) > 0 && Number(value) < IMPOSSIBLE_WPM;

export const readBests = () =>
	Object.fromEntries(Object.entries(read(BESTS)).filter(([, wpm]) => isWpm(wpm))) as Bests;

/** Keeps what another tab saved in the meantime for other options. */
export const saveBest = (key: string, wpm: number) => write(BESTS, { ...readBests(), [key]: wpm });
