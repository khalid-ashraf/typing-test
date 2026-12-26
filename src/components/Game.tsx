import { type ChangeEvent, Fragment, memo, type SyntheticEvent, useRef } from "react";
import type { KeyPress, Run } from "../engine/run";

type Props = {
	run: Run;
	over: boolean;
	onKeys: (keys: KeyPress[]) => void;
	onReset: () => void;
};

const colorOf = (letter: string, written: string | undefined, isPassed: boolean) => {
	if (written === undefined) return isPassed ? "text-red-600" : "text-white";
	return written === letter ? "text-green-600" : "text-red-600";
};

type Letter = { letter: string; color: string; isNext: boolean };

/** The words of the text with the space after each. Extra typed letters are at the end of their word. */
const wordsOf = ({ words, typed }: Run) =>
	words.map((word, i) => {
		const written = typed[i] ?? "";
		const isCurrent = i === typed.length - 1;
		const isPassed = i < typed.length - 1;
		const letters = [...(word + written.slice(word.length))].map((letter, at): Letter => ({
			letter,
			color: colorOf(word[at], written[at], isPassed),
			isNext: isCurrent && at === written.length,
		}));
		if (i === words.length - 1) return { letters };
		const color = isPassed ? "text-green-600" : "text-white";
		const space: Letter = { letter: " ", color, isNext: isCurrent && written.length >= word.length };
		return { letters, space };
	});

// The time on screen changes every second. The text only has to follow the typing.
const Text = memo(({ run, over }: Pick<Props, "run" | "over">) => {
	const show = ({ letter, color, isNext }: Letter, key?: number) => (
		<span
			key={key}
			className={`px-[1px] text-xl ${color} ${isNext && !over ? "underline decoration-blue-500" : ""}`}
		>
			{letter}
		</span>
	);
	return wordsOf(run).map(({ letters, space }, i) => (
		<Fragment key={i}>
			{/* A row never ends inside a word, not even after a hyphen, unless the word is longer than a row. */}
			<span className='inline-block max-w-full'>{letters.map(show)}</span>
			{space && show(space)}
		</Fragment>
	));
});

const block = (e: SyntheticEvent) => e.preventDefault();

const Game = ({ run, over, onKeys, onReset }: Props) => {
	const inputRef = useRef<HTMLTextAreaElement | null>(null);
	const lastKey = useRef<KeyPress | null>(null);

	const typed = run.typed.join(" ");

	/** Turns the change in the field into key presses. */
	const handleChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
		const { value } = e.target;
		let same = 0;
		while (same < typed.length && typed[same] === value[same]) same++;
		const removed = Array<string>(typed.length - same).fill("Backspace");
		const keys = [...removed, ...value.slice(same)];

		// The key press has the exact time, but on-screen keyboards, dictation and the emoji panel do
		// not always send one. Then the last key can be an old one that wrote nothing, such as Shift.
		const pressed = lastKey.current;
		lastKey.current = null;
		const time = pressed && keys.every((key) => key === pressed.key) ? pressed.time : e.timeStamp;
		onKeys(keys.map((key) => ({ key, time })));
	};

	return (
		<div className='max-w-full mt-6 space-y-4'>
			{/* Text Display */}
			<div
				className='border border-gray-300 rounded-md p-6 min-h-35 leading-relaxed cursor-text select-none overflow-wrap-break-word whitespace-pre-wrap wrap-break-word'
				onClick={() => inputRef.current?.focus()}
			>
				<Text
					run={run}
					over={over}
				/>
			</div>

			{/* Hidden Input. It stays in the middle of the screen, so the page never scrolls to it. */}
			<textarea
				ref={inputRef}
				value={typed}
				onChange={handleChange}
				onKeyDown={(e) => (lastKey.current = { key: e.key, time: e.timeStamp })}
				onPaste={block}
				onDrop={block}
				spellCheck={false}
				autoCapitalize='none'
				autoFocus
				className='fixed top-1/2 left-[-9999px] opacity-0'
			/>

			{/* Controls */}
			<button
				onClick={onReset}
				className='px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition'
			>
				Reset
			</button>

			{over && <div className='text-blue-600 font-semibold text-lg'>Test Finished</div>}
		</div>
	);
};

export default Game;
