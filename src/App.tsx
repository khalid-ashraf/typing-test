import { type CSSProperties, type FocusEvent, type KeyboardEvent, type MouseEvent, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Choices from "./components/Choices.tsx";
import Passage from "./components/Passage.tsx";
import Results from "./components/Results.tsx";
import Summary from "./components/Summary.tsx";
import TypingField from "./components/TypingField.tsx";
import { useVisibleArea } from "./components/useVisibleArea.ts";
import { texts, typeNames } from "./content/texts.ts";
import { elapsed, isOver, type KeyPress, newRun, pressKey, type Run } from "./engine/run.ts";
import { beatsBest, isNewBest, score, shown } from "./engine/score.ts";
import { lengthFor, pickTexts, pickWords } from "./engine/text.ts";
import { judge } from "./engine/verdict.ts";
import type { Result } from "./result.ts";
import {
	bestKey,
	NO_CLOCK,
	type Options,
	readBests,
	readOptions,
	saveBest,
	saveOptions,
	textTypes,
	timeName,
	times,
} from "./storage.ts";

const newSeed = () => Math.floor(Math.random() * 2 ** 32);

/** How many words a run without a clock has at least. The last line brings a few more, but never cuts off. */
const wordsFor = (type: Options["type"]) => (type === "plain" ? 25 : 20);

interface Round {
	id: number;
	/** The first text, so that the next round starts with another one. */
	first: string;
	run: Run;
	/** Only after the end. */
	result?: Result;
	/** The whole seconds that have passed, and the speed at that moment. */
	seconds: number;
	wpm: number;
}

function newRound({ seconds, type }: Options, previous?: Round): Round {
	const limit = seconds === NO_CLOCK ? Infinity : seconds * 1000;
	const picked =
		seconds === NO_CLOCK
			? pickWords(texts[type], wordsFor(type), newSeed(), previous?.first)
			: pickTexts(texts[type], lengthFor(limit), newSeed(), previous?.first);
	return {
		id: (previous?.id ?? 0) + 1,
		first: picked[0],
		run: newRun(picked.join(" "), limit),
		seconds: 0,
		wpm: 0,
	};
}

/** Whether the visitor uses a finger most of the time. The keyboard on the screen then opens only after a tap. */
const isTouch = () => matchMedia("(pointer: coarse)").matches;

const App = () => {
	const [options, setOptions] = useState(readOptions);
	const [bests, setBests] = useState(readBests);
	const [round, setRound] = useState(() => newRound(options));
	const [wasCancelled, setWasCancelled] = useState(false);
	const [focused, setFocused] = useState<"text" | "restart">();
	const [hasCapsLock, setHasCapsLock] = useState(false);
	const fieldRef = useRef<HTMLInputElement>(null);
	const restartRef = useRef<HTMLButtonElement>(null);
	const area = useVisibleArea();

	const { run, result } = round;
	const isRunning = run.keys.length > 0 && !result;
	const hasClock = options.seconds !== NO_CLOCK;
	const hasFocus = focused === "text";
	/**
	 * While typing, the game stays in the part of the page above an on-screen keyboard. In a low one,
	 * there is only room for the text, the numbers and Restart.
	 */
	const layout = focused && (area.isLow ? "low" : "typing");
	const lastWord = run.words.length - 1;
	const mustFixLastWord = !result && (run.typed[lastWord]?.length ?? 0) >= run.words[lastWord].length;
	const best = bests[bestKey(options)];

	/** The results screen has no text. */
	const focusText = () => fieldRef.current?.focus({ preventScroll: true });
	useLayoutEffect(() => {
		if (!isTouch()) focusText();
	}, []);

	/** At once, so that the text is there to get the focus, also after the results. */
	const restart = (nextOptions = options) =>
		flushSync(() => {
			setOptions(nextOptions);
			setRound(newRound(nextOptions, round));
		});

	const restartAndFocus = () => {
		restart();
		focusText();
	};

	const choose = (change: Partial<Options>) => {
		const nextOptions = { ...options, ...change };
		saveOptions(nextOptions);
		restart(nextOptions);
	};

	const finish = (finishedRun: Run) => {
		const key = bestKey(options);
		// Another tab may have saved a better one since this page was opened.
		const before = Math.max(best ?? 0, readBests()[key] ?? 0);
		const finalScore = score(finishedRun);
		const numbers = shown(finalScore);
		const isBest = isNewBest(finalScore, before);
		if (isBest) saveBest(key, numbers.wpm);
		const finished: Result = {
			...numbers,
			run: finishedRun,
			best: isBest ? numbers.wpm : before,
			isNewBest: beatsBest(finalScore, before),
			verdict: judge(finishedRun, newSeed(), before).line,
		};
		// At once, so that no key can come in between and end the run a second time.
		flushSync(() => {
			setRound({ ...round, run: finishedRun, result: finished });
			setFocused(undefined); // The text goes away without a blur event
			if (finished.best > 0) setBests({ ...bests, [key]: finished.best });
		});
	};

	const handleKeys = (keys: KeyPress[]) => {
		const nextRun = keys.reduce(pressKey, run);
		if (nextRun.keys.length > 0) setWasCancelled(false);
		// The time can be up before the clock on the screen shows it.
		if (isOver(nextRun, keys[keys.length - 1].time)) finish(nextRun);
		else setRound({ ...round, run: nextRun });
	};

	const leave = (time: number) => {
		if (!isRunning) return;
		if (isOver(run, time)) {
			finish(run);
		} else {
			setWasCancelled(true);
			restart();
		}
	};

	const partOf = (target: EventTarget | null) => {
		if (!target) return undefined;
		return target === fieldRef.current ? "text" : target === restartRef.current ? "restart" : undefined;
	};
	const handleFocus = ({ target }: FocusEvent) => setFocused(partOf(target));
	/** Moving between the text and Restart is not leaving. */
	const handleBlur = ({ relatedTarget, timeStamp }: FocusEvent) => {
		const next = partOf(relatedTarget);
		setFocused(next);
		if (!next) leave(timeStamp);
	};

	// Phones do not always take the focus away when another app or tab opens.
	const handleHidden = useEffectEvent((time: number) => document.hidden && leave(time));
	useEffect(() => {
		const listener = ({ timeStamp }: Event) => handleHidden(timeStamp);
		document.addEventListener("visibilitychange", listener);
		return () => document.removeEventListener("visibilitychange", listener);
	}, []);

	const nextSecond = useEffectEvent(() => {
		// Not a count of the calls: they come late when the computer is busy or was asleep.
		const seconds = Math.floor(elapsed(run, performance.now()) / 1000);
		if (isOver(run, performance.now())) finish(run);
		else setRound({ ...round, seconds, wpm: shown(score(run, run.keys[0].time + seconds * 1000)).wpm });
	});
	useEffect(() => {
		if (!isRunning) return;
		const timer = setInterval(() => nextSecond(), 1000);
		return () => clearInterval(timer);
	}, [isRunning]);

	const checkCapsLock = (e: KeyboardEvent | MouseEvent) =>
		setHasCapsLock(e.getModifierState("CapsLock"));

	/** Below the text. */
	const message = () => {
		if (wasCancelled) return "You left, so the run is cancelled. Case adjourned.";
		if (mustFixLastWord) return "Fix the last word, or press Space to finish.";
		if (isRunning) return "";
		return hasClock ? "Start typing. The clock waits for you." : "Start typing. There is no clock.";
	};

	return (
		<main
			className={layout}
			style={{ "--visible-top": `${area.top}px`, "--visible-height": `${area.height}px` } as CSSProperties}
			onFocus={handleFocus}
			onBlur={handleBlur}
			onKeyDown={checkCapsLock}
			onKeyUp={checkCapsLock}
			onMouseDown={checkCapsLock}
		>
			<header>
				<h1>Typing test</h1>
				{/* The results have it next to the other numbers. */}
				{!result && (
					<p className='best'>
						Best: <strong>{best ? `${best} WPM` : "--"}</strong>
					</p>
				)}
			</header>

			<div className={isRunning ? "options faded" : "options"}>
				<Choices
					className='time-choices'
					name='Time'
					values={times}
					chosen={options.seconds}
					labelOf={timeName}
					onChoose={(seconds) => choose({ seconds })}
					onClicked={focusText}
				/>
				<Choices
					name='Text'
					values={textTypes}
					chosen={options.type}
					labelOf={(type) => typeNames[type]}
					onChoose={(type) => choose({ type })}
					onClicked={focusText}
				/>
			</div>

			<div className={result ? "screen results" : "screen"}>
				<Summary result={result} />
				{result ? (
					<Results
						result={result}
						options={options}
						onAgain={restartAndFocus}
					/>
				) : (
					<>
						<div className='numbers'>
							{hasClock ? (
								<p className='time'>{options.seconds - round.seconds}s</p>
							) : (
								<p className='time words-done'>
									{run.typed.length - 1}/{run.words.length}
								</p>
							)}
							{/* In the first second, the speed jumps around too much to show. */}
							{round.seconds > 0 && <p>{round.wpm} WPM</p>}
							{hasCapsLock && <p className='caps-lock'>Caps Lock is on.</p>}
						</div>

						<div className='box'>
							<Passage
								key={round.id} // A new one for each round, so that nothing glides back to the start
								words={run.words}
								typed={run.typed}
								isWaiting={hasFocus && run.keys.length === 0}
							/>
							{/* Screen readers get the name of the field instead. */}
							{!hasFocus && (
								<p
									className='unfocused'
									aria-hidden
								>
									{isTouch() ? "Tap here, then type." : "Click here to type."}
								</p>
							)}
							<TypingField
								fieldRef={fieldRef}
								run={run}
								onKeys={handleKeys}
							/>
						</div>

						<footer>
							{/* Tells screen readers what changed. */}
							<p role='status'>{message()}</p>
							{/* Nobody sees this one. On its own, it is not told again when the message changes. */}
							<div
								role='status'
								className='for-readers'
							>
								{isRunning && "Run started."}
							</div>
							<button
								ref={restartRef}
								type='button'
								onMouseDown={(e) => e.preventDefault()} // Leaves the focus on the text
								onClick={restartAndFocus}
							>
								Restart
							</button>
						</footer>
					</>
				)}
			</div>
		</main>
	);
};

export default App;
