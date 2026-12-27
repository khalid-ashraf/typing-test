import { type FocusEvent, type KeyboardEvent, type MouseEvent, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import Choices from "./components/Choices.tsx";
import Passage from "./components/Passage.tsx";
import TypingField from "./components/TypingField.tsx";
import { texts } from "./content/texts.ts";
import { elapsed, isOver, type KeyPress, newRun, pressKey, type Run } from "./engine/run.ts";
import { isNewBest, score, shown } from "./engine/score.ts";
import { lengthFor, pickTexts } from "./engine/text.ts";
import { bestKey, type Options, readBests, readOptions, saveBest, saveOptions, textTypes, times } from "./storage.ts";

const typeNames = { plain: "Plain", office: "Office", picky: "Picky" };

interface Round {
	id: number;
	/** The first text, so that the next round starts with another one. */
	first: string;
	run: Run;
	isFinished: boolean;
	/** The whole seconds that have passed, and the speed at that moment. */
	seconds: number;
	wpm: number;
}

function newRound({ seconds, type }: Options, previous?: Round): Round {
	const limit = seconds * 1000;
	const picked = pickTexts(texts[type], lengthFor(limit), Math.floor(Math.random() * 2 ** 32), previous?.first);
	return {
		id: (previous?.id ?? 0) + 1,
		first: picked[0],
		run: newRun(picked.join(" "), limit),
		isFinished: false,
		seconds: 0,
		wpm: 0,
	};
}

const App = () => {
	const [options, setOptions] = useState(readOptions);
	const [bests, setBests] = useState(readBests);
	const [round, setRound] = useState(() => newRound(options));
	const [wasCancelled, setWasCancelled] = useState(false);
	const [hasFocus, setHasFocus] = useState(false);
	const [hasCapsLock, setHasCapsLock] = useState(false);
	const fieldRef = useRef<HTMLInputElement>(null);
	const restartRef = useRef<HTMLButtonElement>(null);

	const { run, isFinished } = round;
	const isRunning = run.keys.length > 0 && !isFinished;
	const best = bests[bestKey(options)];
	const result = isFinished && shown(score(run));

	const focusText = () => fieldRef.current!.focus({ preventScroll: true });
	useLayoutEffect(focusText, []);

	const restart = (nextOptions = options) => {
		setOptions(nextOptions);
		setRound(newRound(nextOptions, round));
	};

	const choose = (change: Partial<Options>) => {
		const nextOptions = { ...options, ...change };
		saveOptions(nextOptions);
		restart(nextOptions);
	};

	const finish = (finishedRun: Run) => {
		setRound({ ...round, run: finishedRun, isFinished: true });
		const key = bestKey(options);
		// Another tab may have saved a better one since this page was opened.
		const latest = Math.max(best ?? 0, readBests()[key] ?? 0);
		const finalScore = score(finishedRun);
		const isBest = isNewBest(finalScore, latest);
		const nextBest = isBest ? shown(finalScore).wpm : latest;
		if (isBest) saveBest(key, nextBest);
		if (nextBest > 0) setBests({ ...bests, [key]: nextBest });
	};

	const handleKeys = (keys: KeyPress[]) => {
		if (isFinished) return;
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

	/** Moving between the text and Restart is not leaving. */
	const handleBlur = ({ relatedTarget, timeStamp }: FocusEvent) => {
		if (relatedTarget !== fieldRef.current && relatedTarget !== restartRef.current) leave(timeStamp);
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
		if (seconds >= options.seconds) finish(run);
		else setRound({ ...round, seconds, wpm: shown(score(run, run.keys[0].time + seconds * 1000)).wpm });
	});
	useEffect(() => {
		if (!isRunning) return;
		const timer = setInterval(() => nextSecond(), 1000);
		return () => clearInterval(timer);
	}, [isRunning]);

	const secondsLeft = isFinished
		? Math.ceil((run.limit - elapsed(run, Infinity)) / 1000)
		: options.seconds - round.seconds;

	const checkCapsLock = (e: KeyboardEvent | MouseEvent) =>
		setHasCapsLock(e.getModifierState("CapsLock"));

	return (
		<main
			onBlur={handleBlur}
			onKeyDown={checkCapsLock}
			onKeyUp={checkCapsLock}
			onMouseDown={checkCapsLock}
		>
			<header>
				<h1>Typing test</h1>
				<p className='best'>
					Best: <strong>{best ? `${best} WPM` : "--"}</strong>
				</p>
			</header>

			<div className={isRunning ? "options faded" : "options"}>
				<Choices
					name='Time'
					values={times}
					chosen={options.seconds}
					labelOf={(seconds) => `${seconds}s`}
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

			<div className='numbers'>
				<p className='time'>{secondsLeft}s</p>
				{/* In the first second, the speed jumps around too much to show. */}
				{!isFinished && round.seconds > 0 && <p>{round.wpm} WPM</p>}
				{result && <strong>{result.wpm} WPM</strong>}
				{result && <strong>{result.accuracy}% accuracy</strong>}
				{hasCapsLock && !isFinished && <p className='caps-lock'>Caps Lock is on.</p>}
			</div>

			<div className='box'>
				<Passage
					key={round.id} // A new one for each round, so that nothing glides back to the start
					words={run.words}
					typed={run.typed}
					isWaiting={hasFocus && run.keys.length === 0}
					isLocked={isFinished}
				/>
				{!hasFocus && !isFinished && <p className='unfocused'>Click here to type.</p>}
				<TypingField
					fieldRef={fieldRef}
					run={run}
					onKeys={handleKeys}
					onFocusChange={setHasFocus}
				/>
			</div>

			<footer>
				<p>
					{wasCancelled
						? "You left, so the run is cancelled. Case adjourned."
						: run.keys.length === 0 && "Start typing. The clock waits for you."}
				</p>
				<button
					ref={restartRef}
					type='button'
					onMouseDown={(e) => e.preventDefault()} // Leaves the focus on the text
					onClick={() => {
						restart();
						focusText();
					}}
				>
					Restart
				</button>
			</footer>
		</main>
	);
};

export default App;
