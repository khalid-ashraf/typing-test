import { Fragment, memo, useEffect, useEffectEvent, useLayoutEffect, useRef } from "react";
import type { Run } from "../engine/run.ts";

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
};

/**
 * Three rows of the text, or fewer in a very low window, with the cursor on the letter to type next.
 * Screen readers get the text as one paragraph instead.
 * Not in memo(): in this version of React, useEffectEvent then keeps using the first render.
 */
const Passage = ({ words, typed, isWaiting }: Props) => {
	const rowsRef = useRef<HTMLDivElement>(null);
	const textRef = useRef<HTMLDivElement>(null);
	const cursorRef = useRef<HTMLSpanElement>(null);

	const wordAt = typed.length - 1;
	const letterAt = typed[wordAt].length;

	/**
	 * Puts the cursor before the next letter, and the row of that letter in the middle, unless it is
	 * the first. Without a middle, it is at the top, because the rows to come matter more.
	 */
	const placeCursor = () => {
		const text = textRef.current!;
		const letters = text.children[wordAt].children;
		const next = letters[letterAt]?.getBoundingClientRect();
		// At the end of a word, the cursor is after its last letter.
		const { top, height, right } = next ?? letters[letters.length - 1].getBoundingClientRect();
		const origin = text.getBoundingClientRect();
		const rowHeight = parseFloat(getComputedStyle(text).lineHeight);
		const row = Math.floor((top + height / 2 - origin.top) / rowHeight);
		const hasMiddle = rowsRef.current!.clientHeight > 2.5 * rowHeight;
		const rowsAbove = hasMiddle ? Math.max(0, row - 1) : row;
		text.style.translate = `0 ${-rowsAbove * rowHeight}px`;
		cursorRef.current!.style.translate = `${(next?.left ?? right) - origin.left}px ${(row - rowsAbove) * rowHeight}px`;
	};
	useLayoutEffect(placeCursor, [wordAt, letterAt]);

	// The letters also move when the window or the number of rows changes, and when the fonts arrive.
	const placeAgain = useEffectEvent(placeCursor);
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
