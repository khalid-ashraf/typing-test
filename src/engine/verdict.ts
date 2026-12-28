import { verdicts } from "../content/verdicts.ts";
import { randomFrom } from "./random.ts";
import { elapsed, type Run } from "./run.ts";
import { beatsBest, isPress, missedKeys, score, shown } from "./score.ts";

export type VerdictCase = keyof typeof verdicts;

const FEW_PRESSES = 10;
/** The average on a keyboard is 52 WPM. Up to 4 more or less counts as average. */
const AVERAGE_WPM = 52;
const AVERAGE_RANGE = 4;
const FAST_WPM = 70;
const ACCURATE = 95;
const INACCURATE = 90;
/** One key is the problem if it was missed this often, and for at least half of all missed keys. */
const BAD_KEY_MISSES = 3;
/** Many corrections are this many letters, and this share of everything typed. */
const MANY_DELETED = 8;
const MANY_DELETED_SHARE = 0.15;
/** Slowing down is typing at less than this share of the speed before. */
const SLOWED_TO = 0.6;

/** Keys that need a name in the middle of a sentence. */
const keyNames: Record<string, string> = {
	".": "full stop",
	",": "comma",
	":": "colon",
	"?": "question mark",
	"!": "exclamation mark",
	"'": "apostrophe",
	'"': "quote",
	"-": "hyphen",
	"(": "left bracket",
	")": "right bracket",
};
export const keyName = (key: string) => keyNames[key] ?? key;

/** Compares the last third of the run with the time before it. */
function slowedDown(run: Run) {
	const presses = run.keys.filter(isPress);
	const start = presses[0].time;
	const third = elapsed(run, Infinity) / 3;
	const late = presses.filter(({ time }) => time - start >= third * 2).length;
	const early = presses.length - late;
	return late < (early / 2) * SLOWED_TO;
}

function pickCase(run: Run, best?: number): VerdictCase {
	const result = score(run);
	const { presses, mistakes, deleted } = result;
	const { wpm, raw } = shown(result);
	const [worst, ...others] = missedKeys(run);

	if (presses < FEW_PRESSES) return "hardlyTyped";
	if (beatsBest(result, best)) return "newBest";
	if (worst?.count >= BAD_KEY_MISSES && worst.count >= others.reduce((sum, { count }) => sum + count, 0)) {
		return "badKey";
	}
	if (deleted >= MANY_DELETED && deleted >= presses * MANY_DELETED_SHARE) return "corrections";
	if (raw >= FAST_WPM && result.accuracy < INACCURATE) return "fastWrong";
	if (wpm >= FAST_WPM && result.accuracy >= ACCURATE) return "fastAccurate";
	// These two joke about being slow. Without a clock, that is what the run is for.
	const hasClock = run.limit < Infinity;
	if (hasClock && slowedDown(run)) return "slowedDown";
	if (hasClock && wpm < AVERAGE_WPM - AVERAGE_RANGE && mistakes === 0) return "careful";
	if (Math.abs(wpm - AVERAGE_WPM) <= AVERAGE_RANGE) return "average";
	return "other";
}

/**
 * The verdict on a finished run. `best` is the personal best before this run, if there is one.
 * The seed picks one of the lines, and the same seed always picks the same one.
 */
export function judge(run: Run, seed: number, best?: number) {
	const name = pickCase(run, best);
	const lines = verdicts[name];
	const result = score(run);
	const [worst] = missedKeys(run);
	const facts: Record<string, string | number | undefined> = {
		...result,
		...shown(result),
		best: Math.round(best ?? 0),
		key: worst && keyName(worst.key),
		misses: worst?.count,
	};
	const line = lines[Math.floor(randomFrom(seed)() * lines.length)];
	return { case: name, line: line.replace(/\{(\w+)\}/g, (_, fact: string) => String(facts[fact])) };
}
