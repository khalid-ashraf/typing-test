import { useCallback, useEffect, useState } from "react";
import "./App.css";

import Navbar from "./components/Navbar";
import Testbar from "./components/Testbar";
import Game from "./components/Game";

import data from "../data.json";

const App = () => {
	// Load personal best from session storage on mount
	const [personalBest, setPersonalBest] = useState(() => {
		const saved = sessionStorage.getItem("typingTestPersonalBest");
		return saved ? parseInt(saved, 10) : 0;
	});

	// Game metrics state
	const [wpm, setWpm] = useState(0);
	const [accuracy, setAccuracy] = useState(100);
	const [timeLeft, setTimeLeft] = useState(60);
	const [finished, setFinished] = useState(false);

	// Difficulty state
	const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("easy");
	const [resetTrigger, setResetTrigger] = useState(0);

	// Save personal best to session storage whenever it changes
	useEffect(() => {
		sessionStorage.setItem("typingTestPersonalBest", personalBest.toString());
	}, [personalBest]);

	// Check for new personal best when game finishes
	useEffect(() => {
		if (finished && wpm > personalBest) {
			setPersonalBest(wpm);
		}
	}, [finished, wpm, personalBest]);

	// Handle difficulty change with reset
	const handleDifficultyChange = (newDifficulty: "easy" | "medium" | "hard") => {
		setDifficulty(newDifficulty);
		setResetTrigger((prev) => prev + 1); // Trigger reset
		setFinished(false); // Reset finished state
		setWpm(0); // Reset WPM
		setAccuracy(100); // Reset accuracy
		setTimeLeft(60); // Reset time
	};

	const handleMetricsUpdate = useCallback((metrics: { wpm: number; accuracy: number; timeLeft: number }) => {
		setWpm(metrics.wpm);
		setAccuracy(metrics.accuracy);
		setTimeLeft(metrics.timeLeft);
	}, []);

	return (
		<div className='flex flex-col items-center max-w-full'>
			<Navbar personalBest={personalBest} />
			<Testbar
				wpm={wpm}
				accuracy={accuracy}
				time={timeLeft}
				difficulty={difficulty}
				onDifficultyChange={handleDifficultyChange}
			/>
			<Game
				key={resetTrigger} // Force re-render when resetTrigger changes
				text={data[difficulty][0].text}
				onMetricsUpdate={handleMetricsUpdate}
				onFinishedChange={setFinished}
			/>
		</div>
	);
};

export default App;
