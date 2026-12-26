import { useEffect, useEffectEvent, useState } from "react";
import "./App.css";

import Navbar from "./components/Navbar";
import Testbar from "./components/Testbar";
import Game from "./components/Game";
import { texts } from "./content/texts";
import { elapsed, isOver, type KeyPress, newRun, pressKey, type Run } from "./engine/run";
import { isNewBest, score, shown } from "./engine/score";
import { lengthFor, pickTexts } from "./engine/text";

type Difficulty = "easy" | "medium" | "hard";

const LIMIT = 60_000;
const textTypes = { easy: "plain", medium: "office", hard: "picky" } as const;

const newTexts = (difficulty: Difficulty, previous?: string) =>
	pickTexts(texts[textTypes[difficulty]], lengthFor(LIMIT), Math.floor(Math.random() * 2 ** 32), previous);

const App = () => {
	// Load personal best from session storage on mount
	const [personalBest, setPersonalBest] = useState(() => {
		const saved = sessionStorage.getItem("typingTestPersonalBest");
		return saved ? parseInt(saved, 10) : 0;
	});

	const [difficulty, setDifficulty] = useState<Difficulty>("easy");
	const [picked, setPicked] = useState(() => newTexts("easy"));
	const [run, setRun] = useState(() => newRun(picked.join(" "), LIMIT));
	// The moment the numbers on screen are from, on the same clock as the key presses.
	const [now, setNow] = useState(0);
	const [runCount, setRunCount] = useState(0);

	const over = isOver(run, now);
	const time = elapsed(run, now);
	const { wpm, accuracy } = shown(score(run, now));

	// Save personal best to session storage whenever it changes
	useEffect(() => {
		sessionStorage.setItem("typingTestPersonalBest", personalBest.toString());
	}, [personalBest]);

	const update = (nextRun: Run, nextNow: number) => {
		setRun(nextRun);
		setNow(nextNow);
		if (!isOver(nextRun, nextNow)) return;
		const result = score(nextRun);
		if (isNewBest(result, personalBest)) setPersonalBest(shown(result).wpm);
	};

	// Counts the seconds. Does nothing before the first letter and after the end.
	const tick = useEffectEvent(() => update(run, performance.now()));
	const running = run.keys.length > 0 && !over;
	useEffect(() => {
		if (!running) return;
		const interval = setInterval(() => tick(), 1000);
		return () => clearInterval(interval);
	}, [running]);

	const handleKeys = (keys: KeyPress[]) => {
		update(keys.reduce(pressKey, run), Math.max(now, ...keys.map(({ time }) => time)));
	};

	const restart = (nextDifficulty: Difficulty) => {
		const nextPicked = newTexts(nextDifficulty, picked[0]);
		setDifficulty(nextDifficulty);
		setPicked(nextPicked);
		setRun(newRun(nextPicked.join(" "), LIMIT));
		setNow(0);
		setRunCount(runCount + 1);
		// On a phone, Reset is far below the start of the text.
		window.scrollTo(0, 0);
	};

	return (
		<div className='flex flex-col items-center max-w-full'>
			<Navbar personalBest={personalBest} />
			<Testbar
				// In the first second, the speed jumps around too much to show.
				wpm={over || time >= 1000 ? wpm : 0}
				accuracy={accuracy}
				time={Math.ceil((LIMIT - time) / 1000)}
				difficulty={difficulty}
				onDifficultyChange={restart}
			/>
			<Game
				key={runCount} // A new one for each run, which also puts the focus back on the text
				run={run}
				over={over}
				onKeys={handleKeys}
				onReset={() => restart(difficulty)}
			/>
		</div>
	);
};

export default App;
