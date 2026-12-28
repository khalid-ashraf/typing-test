import type { ReactNode } from "react";
import type { Run } from "../engine/run.ts";

type Props = {
	run: Run;
	/** The whole seconds that have passed, and the speed at that moment. */
	seconds: number;
	wpm: number;
	/** Whether these are the final numbers. */
	isOver?: boolean;
	/** What stands at the end of the row. */
	children?: ReactNode;
};

/** The time left and the speed, above the text. Without a clock, the words done take the place of the time. */
const Numbers = ({ run: { limit, words, typed, complete }, seconds, wpm, isOver, children }: Props) => (
	<div className='numbers'>
		{limit < Infinity ? (
			<p className='time'>{limit / 1000 - seconds}s</p>
		) : (
			<p className='time words-done'>
				{complete ? words.length : typed.length - 1}/{words.length}
			</p>
		)}
		{/* In the first second, the speed jumps around too much to show. */}
		{(seconds > 0 || isOver) && <p>{wpm} WPM</p>}
		{children}
	</div>
);

export default Numbers;
