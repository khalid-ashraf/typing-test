import { useEffect, useRef, useState } from "react";

type CharStatus = "pending" | "correct" | "incorrect";

type Props = {
	text: string;
	onMetricsUpdate: (metrics: { wpm: number; accuracy: number; timeLeft: number }) => void;
	onFinishedChange: (finished: boolean) => void;
};

const Game = ({ text, onMetricsUpdate, onFinishedChange }: Props) => {
	const targetChars = text.toLowerCase().replace(/\./g, "").split("");

	const [typedChars, setTypedChars] = useState<string>("");
	const [statuses, setStatuses] = useState<CharStatus[]>(targetChars.map(() => "pending"));

	const [started, setStarted] = useState<boolean>(false);
	const [timeLeft, setTimeLeft] = useState<number>(60);
	const [finished, setFinished] = useState<boolean>(false);

	const inputRef = useRef<HTMLTextAreaElement | null>(null);

	// Metrics
	const correctChars = statuses.filter((status) => status === "correct").length;
	const timeElapsed = started ? (60 - timeLeft) / 60 : 0; // Convert to minutes
	const wpm = timeElapsed > 0 ? Math.round(correctChars / 5 / timeElapsed) : 0;
	const accuracy = Math.round((correctChars / targetChars.length) * 100);

	// Input Handlers
	const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
		const value = e.target.value.toLowerCase();
		if (!started && value.length > 0) {
			setStarted(true);
		}

		const clamped = value.slice(0, targetChars.length);
		setTypedChars(clamped);
	};

	const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
		// Prevent Ctrl+V from pasting
		if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "v") {
			e.preventDefault();
		}
	};

	const resetTest = () => {
		setTypedChars("");
		setStatuses(targetChars.map(() => "pending"));
		setStarted(false);
		setTimeLeft(60);
		setFinished(false);
	};

	// Effects
	useEffect(() => {
		if (!started || finished) return;

		const interval = setInterval(() => {
			setTimeLeft((prev) => {
				if (prev <= 1) {
					setFinished(true);
					return 0;
				}
				return prev - 1;
			});
		}, 1000);

		return () => clearInterval(interval);
	}, [started, finished]);

	// Update statuses when typedChars changes
	useEffect(() => {
		const newStatuses = targetChars.map((char, i) => {
			if (i >= typedChars.length) return "pending";

			return typedChars[i] === char ? "correct" : "incorrect";
		});

		setStatuses(newStatuses);

		// End test if all characters have been typed
		if (typedChars.length === targetChars.length && !finished) {
			setFinished(true);
		}
	}, [typedChars, targetChars, finished]);

	// Update metrics when they change
	useEffect(() => {
		onMetricsUpdate({ wpm, accuracy, timeLeft });
	}, [wpm, accuracy, timeLeft, onMetricsUpdate]);

	// Notify parent when finished state changes
	useEffect(() => {
		onFinishedChange(finished);
	}, [finished, onFinishedChange]);

	return (
		<div className='max-w-full mt-6 space-y-4'>
			{/* Text Display */}
			<div
				className='border border-gray-300 rounded-md p-6 min-h-35 leading-relaxed cursor-text select-none overflow-wrap-break-word whitespace-pre-wrap wrap-break-word'
				onClick={() => inputRef.current?.focus()}
			>
				{targetChars.map((ch, i) => {
					const status = statuses[i];
					const isCurrent = i === typedChars.length && !finished;

					const base = "px-[1px] text-xl";

					const color =
						status === "correct"
							? "text-green-600"
							: status === "incorrect"
								? "text-red-600"
								: "text-white";

					const underline = isCurrent ? "underline decoration-blue-500" : "";

					return (
						<span
							key={i}
							className={`${base} ${color} ${underline}`}
						>
							{ch === " " ? "\u00A0" : ch}
						</span>
					);
				})}
			</div>

			{/* Hidden Input */}
			<textarea
				ref={inputRef}
				value={typedChars}
				onChange={handleChange}
				onKeyDown={handleKeyDown}
				spellCheck={false}
				autoFocus
				className='absolute left-[-9999px] opacity-0'
			/>

			{/* Controls */}
			<button
				onClick={() => {
					resetTest();
					inputRef.current?.focus();
				}}
				className='px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition'
			>
				Reset
			</button>

			{finished && <div className='text-blue-600 font-semibold text-lg'>Test Finished</div>}
		</div>
	);
};

export default Game;
