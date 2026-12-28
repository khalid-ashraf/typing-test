// Reads what changed in the text field. On-screen keyboards do not send a useful key press for each
// letter: they put in whole words, and replace them. So only what stands in the field counts.

/** What phones put in place of the plain characters on a keyboard. */
const typographic: [find: RegExp, plain: string][] = [
	[/[‘’‚‛ʼ]/g, "'"],
	[/[“”„‟«»]/g, '"'],
	[/[‐‑‒–—―−]/g, "-"],
	// Emojis and control characters are in no text, and the engine ignores them.
	[/[\p{C}\u{10000}-\u{10FFFF}]/gu, ""],
];

/** The text as the engine counts it. */
export const toPlain = (text: string) => typographic.reduce((sum, [find, plain]) => sum.replace(find, plain), text);

const backspaces = (count: number) => Array<string>(count).fill("Backspace");

/** How many characters are the same at the start of both texts. */
function sameStart(a: string, b: string) {
	let length = 0;
	while (length < a.length && a[length] === b[length]) length++;
	return length;
}

const reversed = (text: string) => [...text].reverse().join("");

/**
 * The keys that turn the text before into the one after, as if everything was typed by hand: first
 * Backspace, then the new letters. Backspace cannot reach the first `locked` characters, which are
 * words that are done and correct.
 */
export function keysBetween(before: string, after: string, locked = 0): string[] {
	const start = sameStart(before, after);
	if (start >= locked) return [...backspaces(before.length - start), ...after.slice(start)];

	const end = sameStart(reversed(before.slice(start)), reversed(after.slice(start)));
	// Nothing was replaced, so these letters only landed in the wrong place. Typing goes on at the end.
	if (before.length - end === start) return [...after.slice(start, after.length - end)];
	// Only words that are done were replaced, and nobody could do that by hand.
	if (before.length - end <= locked) return [];
	// The rest was replaced too. It starts after as many words as are done.
	const done = before.slice(0, locked).split(" ").length - 1;
	const rest = after.split(" ").slice(done).join(" ") || after.slice(start);
	return keysBetween(before.slice(locked), rest);
}
