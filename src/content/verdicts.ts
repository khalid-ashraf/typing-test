// What the judge says after a run. The rules that pick a case are in ../engine/verdict.ts.
// Lines tease the typing, never the person. Numbers are filled in from the run:
// {wpm}, {raw}, {accuracy}, {mistakes}, {deleted}, {best}, {key} and {misses}.

export const verdicts = {
	/** Fewer than 10 letters. */
	hardlyTyped: [
		"The judge looked down, looked up, and it was over.",
		"Not enough evidence. Case dismissed.",
		"That was a very short statement. No further questions.",
	],
	/** Faster than the best run so far, with enough accuracy to count. */
	newBest: [
		"{wpm} WPM. Your old best was {best}. It has been informed.",
		"New best: {wpm} WPM. Please update your statement.",
		"Up from {best} to {wpm} WPM. The court stands corrected.",
	],
	/** One key was missed again and again. */
	badKey: [
		"The {key} key is pressing charges. {misses} of them.",
		"You missed the {key} key {misses} times. It took it personally.",
		"The {key} key was right where you left it. {misses} times.",
	],
	/** Many letters were taken back. */
	corrections: [
		"{deleted} letters withdrawn. The court has kept copies.",
		"Backspace would like to be named as a co-author.",
		"You deleted {deleted} letters. The judge had already seen them.",
	],
	/** Fast, with many mistakes. */
	fastWrong: [
		"{raw} WPM raw, {accuracy}% accurate. One of those needs a lawyer.",
		"You got there very quickly. It was not where the text was going.",
		"{mistakes} mistakes at high speed. Very efficient.",
	],
	/** Fast and accurate. */
	fastAccurate: [
		"{wpm} WPM, {accuracy}% accurate. The judge has asked to see your keyboard.",
		"Fast and tidy. The court finds this very inconvenient.",
		"{wpm} WPM. The prosecution had a speech ready. It has gone home.",
	],
	/** Much slower in the last third than before it. */
	slowedDown: [
		"The keys went quiet towards the end. The text noticed.",
		"The opening statement was brisk. The closing one took its time.",
		"You slowed down near the end. So does every project.",
	],
	/** Slower than average, without a single mistake. */
	careful: [
		"No mistakes. The text is grateful, and in no hurry either.",
		"Zero mistakes at {wpm} WPM. Nothing to judge, so the judge is bored.",
		"100% accurate. Every letter got its own appointment.",
	],
	/** Close to the average of 52 WPM. */
	average: [
		"{wpm} WPM. The average is 52. The jury went out for lunch.",
		"The average is 52 WPM. You got {wpm}. That is very hard to joke about.",
		"{wpm} WPM. The average is 52, and it enjoys the company.",
	],
	/** Anything else. */
	other: [
		"The judge has seen everything, and would like a moment.",
		"{wpm} WPM, {accuracy}% accurate. The court has written it down.",
		"The jury is split. One of them was watching the cursor.",
	],
} as const;
