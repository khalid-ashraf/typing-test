// The state of a run, built from one list of key presses. Times are in milliseconds.

/** One key press: a single character, " " or "Backspace". */
export interface KeyPress {
	key: string;
	time: number;
}

/** A key press that counted, with what the text looked like just before it. */
export interface LoggedKey extends KeyPress {
	/** The next character of the text. After the last letter of a word, this is " ". */
	expected: string;
}

export interface Run {
	readonly words: readonly string[];
	/** How long the run lasts, in milliseconds. Infinity for no limit. */
	readonly limit: number;
	/** What was typed for each word so far. The last one is the current word. */
	readonly typed: readonly string[];
	/** Every key press that counted. The clock starts at the first one. */
	readonly keys: readonly LoggedKey[];
	/** Whether the end of the text was reached. */
	readonly complete: boolean;
}

export function newRun(text: string, limit: number): Run {
	return { words: text.split(" "), limit, typed: [""], keys: [], complete: false };
}

/** How long the run has lasted at a moment in time. It stops growing at the end of the run. */
export function elapsed({ keys, limit, complete }: Run, now: number) {
	if (keys.length === 0) return 0;
	const start = keys[0].time;
	// Never add the limit to the start: rounding can make the result a little less than the limit,
	// and then the run would never end.
	const length = complete ? keys[keys.length - 1].time - start : limit;
	return Math.max(0, Math.min(now - start, length));
}

export function isOver(run: Run, now: number) {
	return run.complete || (run.keys.length > 0 && elapsed(run, now) >= run.limit);
}

/** Anything that shows as one character, except a space. Leaves out keys such as "Enter". */
const isLetter = (key: string) => key.length === 1 && /[^\s\p{C}]/u.test(key);

/** The run after one more key press. A key that changes nothing gives back the same run. */
export function pressKey(run: Run, { key, time }: KeyPress): Run {
	const { words, typed } = run;
	// Only a letter starts the clock.
	if (run.keys.length === 0 ? !isLetter(key) : isOver(run, time)) return run;

	const index = typed.length - 1;
	const word = words[index];
	const current = typed[index];
	const before = typed.slice(0, -1);
	const isLast = index === words.length - 1;
	const pressed = { key, time, expected: word[current.length] ?? " " };
	const keys = [...run.keys, pressed];

	if (key === "Backspace") {
		if (current) return { ...run, keys, typed: [...before, current.slice(0, -1)] };
		if (!canGoBack(run, index)) return run;
		return { ...run, keys, typed: before };
	}
	if (key === " ") {
		return isLast ? { ...run, keys, complete: true } : { ...run, keys, typed: [...typed, ""] };
	}
	if (!isLetter(key)) return run;
	return { ...run, keys, typed: [...before, current + key], complete: isLast && current + key === word };
}

/** Whether Backspace goes from this word back into the one before. It does only if there is something to correct. */
const canGoBack = ({ words, typed }: Run, index: number) => index > 0 && typed[index - 1] !== words[index - 1];

/** How many letters and spaces at the start of the run Backspace cannot reach any more. */
export function lockedLength(run: Run) {
	let first = run.typed.length - 1;
	while (canGoBack(run, first)) first--;
	return run.typed.slice(0, first).reduce((sum, word) => sum + word.length + 1, 0);
}

/** How many times Backspace takes back a whole word. Between two words, that is the one before. */
export function backspacesForWord({ typed }: Run) {
	const [before = "", current] = ["", ...typed].slice(-2);
	return current.length || before.length + 1;
}

/** The run after a whole list of key presses. */
export function play(text: string, limit: number, keys: readonly KeyPress[]) {
	return keys.reduce(pressKey, newRun(text, limit));
}
