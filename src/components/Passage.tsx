import { Fragment, memo, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { letterAt, type Move, placeOf } from "../engine/replay.ts";
import type { Run } from "../engine/run.ts";
import { useTimeline } from "./useTimeline.ts";

type WordProps = { word: string; written?: string; isPassed: boolean };

const stateOf = (letter: string | undefined, written: string | undefined, isPassed: boolean) => {
	if (written === undefined) return isPassed ? "wrong" : "";
	return written === letter ? "right" : "wrong";
};

/** One word of the text. Extra typed letters are at its end. */
const Word = memo(({ word, written = "", isPassed }: WordProps) => (
	<span className='word'>
		{[...(word + written.slice(word.length))].map((letter, at) => (
			<span
				key={at}
				className={stateOf(word[at], written[at], isPassed)}
			>
				{letter}
			</span>
		))}
	</span>
));

type Props = Pick<Run, "words" | "typed"> & {
	/** Whether the cursor blinks, to show that the text waits for the first letter. */
	isWaiting: boolean;
	/** The best run, to race against. */
	ghost?: readonly Move[];
	/** When the first letter was typed. Without it, the ghost waits out of sight. */
	start?: number;
};

/**
 * Where a letter is: how far from the left of the text, and in which row. After the last letter of a
 * word, that is right behind it.
 */
function spotOf(text: HTMLElement, word: number, letter: number) {
	const letters = text.children[word].children;
	const next = letters[letter]?.getBoundingClientRect();
	const { top, height, right } = next ?? letters[letters.length - 1].getBoundingClientRect();
	const origin = text.getBoundingClientRect();
	const rowHeight = parseFloat(getComputedStyle(text).lineHeight);
	return {
		left: (next?.left ?? right) - origin.left,
		row: Math.floor((top + height / 2 - origin.top) / rowHeight),
		rowHeight,
	};
}

/**
 * Three rows of the text, or fewer in a very low window, with the cursor on the letter to type next.
 * Screen readers get the text as one paragraph instead.
 * Not in memo(): in this version of React, useEffectEvent then keeps using the first render.
 */
const Passage = ({ words, typed, isWaiting, ghost, start }: Props) => {
	const rowsRef = useRef<HTMLDivElement>(null);
	const textRef = useRef<HTMLDivElement>(null);
	const cursorRef = useRef<HTMLSpanElement>(null);
	const ghostRef = useRef<HTMLSpanElement>(null);
	/** Undefined while there is no ghost on the screen. */
	const ghostRow = useRef<number>(undefined);
	const [ghostPlace, setGhostPlace] = useState<number>();

	const wordAt = typed.length - 1;
	const typedLetters = typed[wordAt].length;

	useTimeline(ghost && start, (time) => {
		const next = ghost!.findIndex((move) => move.time > time);
		setGhostPlace(ghost!.at(next < 0 ? -1 : next - 1)!.place);
		return ghost![next]?.time ?? Infinity;
	});
	const showsGhost = ghost && start !== undefined && ghostPlace !== undefined;
	// Switched off. Its old place would be wrong when it is switched on again.
	if (!ghost && ghostPlace !== undefined) setGhostPlace(undefined);
	/** On the letter to type next, only the cursor shows. In a shorter text, the ghost waits at the end. */
	const isCovered = showsGhost && Math.min(ghostPlace, words.join(" ").length) === placeOf({ words, typed });

	/**
	 * Puts the cursor before the next letter, and the row of that letter in the middle, unless it is
	 * the first. Without a middle, it is at the top, because the rows to come matter more.
	 */
	const placeCursor = () => {
		const text = textRef.current!;
		const { left, row, rowHeight } = spotOf(text, wordAt, typedLetters);
		const hasMiddle = rowsRef.current!.clientHeight > 2.5 * rowHeight;
		const rowsAbove = hasMiddle ? Math.max(0, row - 1) : row;
		text.style.translate = `0 ${-rowsAbove * rowHeight}px`;
		cursorRef.current!.style.translate = `${left}px ${(row - rowsAbove) * rowHeight}px`;
	};
	useLayoutEffect(placeCursor, [wordAt, typedLetters]);

	const placeGhost = () => {
		const mark = ghostRef.current;
		if (!mark || ghostPlace === undefined) {
			ghostRow.current = undefined;
			return;
		}
		const { word, letter } = letterAt(words, ghostPlace);
		const { left, row, rowHeight } = spotOf(textRef.current!, word, letter);
		// Within a row it glides like the cursor. To its first place and to another row it jumps, and
		// never slides across the text.
		mark.style.transition = row === ghostRow.current ? "" : "none";
		mark.style.translate = `${left}px ${row * rowHeight}px`;
		ghostRow.current = row;
	};
	// Extra letters move the ones after them, and with them the ghost.
	useLayoutEffect(placeGhost, [words, typed, ghostPlace, showsGhost]);

	// The letters also move when the window or the number of rows changes, and when the fonts arrive.
	const placeAgain = useEffectEvent(() => {
		placeCursor();
		placeGhost();
	});
	useEffect(() => {
		const place = () => placeAgain();
		const resizes = new ResizeObserver(place);
		resizes.observe(textRef.current!);
		resizes.observe(rowsRef.current!);
		document.fonts.addEventListener("loadingdone", place);
		return () => {
			resizes.disconnect();
			document.fonts.removeEventListener("loadingdone", place);
		};
	}, []);

	return (
		<>
			<p className='for-readers'>{words.join(" ")}</p>
			<div
				ref={rowsRef}
				className='rows'
				aria-hidden
			>
				<div
					ref={textRef}
					className='text'
				>
					{words.map((word, i) => (
						<Fragment key={i}>
							<Word
								word={word}
								written={typed[i]}
								isPassed={i < wordAt}
							/>{" "}
						</Fragment>
					))}
					{/* In the text, so that it moves with the rows. */}
					{showsGhost && (
						<span
							ref={ghostRef}
							className={isCovered ? "ghost covered" : "ghost"}
						/>
					)}
				</div>
				<span
					ref={cursorRef}
					className={isWaiting ? "cursor waiting" : "cursor"}
				/>
			</div>
		</>
	);
};

export default Passage;
