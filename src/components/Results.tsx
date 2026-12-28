import { type RefObject, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { typeNames } from "../content/texts.ts";
import { missedKeys } from "../engine/score.ts";
import { keyName } from "../engine/verdict.ts";
import type { Result } from "../result.ts";
import { type Options, timeName } from "../storage.ts";
import SpeedChart from "./SpeedChart.tsx";
import Stat from "./Stat.tsx";
import { useInputPause } from "./useInputPause.ts";

type Props = {
	result: Result;
	options: Options;
	onAgain: () => void;
	replayRef: RefObject<HTMLButtonElement | null>;
	onReplay: () => void;
};

const focusAndSelect = (field: HTMLInputElement | null) => {
	if (!field) return; // The visitor left the results before the clipboard answered
	field.focus();
	field.select();
	field.scrollLeft = 0; // The browser shows the end of the line
};

/** Everything on the results screen below the summary. */
const Results = ({ result, options, onAgain, replayRef, onReplay }: Props) => {
	const [copy, setCopy] = useState<"none" | "done" | "failed">("none");
	const againRef = useRef<HTMLButtonElement>(null);
	const messageRef = useRef<HTMLParagraphElement>(null);
	const lineRef = useRef<HTMLInputElement>(null);
	useInputPause();

	useLayoutEffect(() => {
		const focus = () => againRef.current!.focus({ preventScroll: true });
		if (document.hasFocus()) {
			focus();
			return;
		}
		// The visitor is in another tab, or on the page around the game. Taking the focus now would
		// pull it out of that page, so the button gets it when they come back.
		window.addEventListener("focus", focus, { once: true });
		return () => window.removeEventListener("focus", focus);
	}, []);

	const { wpm, accuracy, raw, best, isNewBest, verdict, run } = result;
	const missed = missedKeys(run).slice(0, 3);
	const line = `Typing test (${timeName(options.seconds)}, ${typeNames[options.type]}): ${wpm} WPM, ${accuracy}% accuracy. "${verdict}"`;

	const copyLine = async () => {
		// Empty first, so that a second copy is announced too.
		setCopy("none");
		try {
			await navigator.clipboard.writeText(line);
		} catch {
			// Blocked, or not available at all.
			flushSync(() => setCopy("failed"));
			focusAndSelect(lineRef.current); // Also when the line was there already
			return;
		}
		flushSync(() => setCopy("done"));
		// On a narrow screen, the message can be below the window. It has no height before it has a text.
		messageRef.current?.scrollIntoView({ block: "nearest" });
	};

	return (
		<>
			<p className='stats more'>
				<Stat
					value={raw}
					name='raw WPM'
				/>{" "}
				<Stat
					value={best || "--"}
					name={isNewBest ? "New best" : "best"}
					isNew={isNewBest}
				/>
			</p>
			<SpeedChart run={run} />
			{missed.length > 0 && (
				<p className='missed'>
					Missed most: {missed.map(({ key, count }) => `${keyName(key)} (${count})`).join(", ")}
				</p>
			)}
			<div className='actions'>
				<button
					ref={againRef}
					type='button'
					onClick={onAgain}
				>
					Appeal: try again
				</button>
				<button
					ref={replayRef}
					type='button'
					onClick={onReplay}
				>
					See the evidence
				</button>
				<button
					type='button'
					onClick={copyLine}
				>
					Copy result
				</button>
				{copy === "failed" ? (
					<label>
						<span>Copy it by hand:</span>
						<input
							ref={lineRef}
							type='text'
							readOnly
							value={line}
						/>
					</label>
				) : (
					<p
						ref={messageRef}
						role='status'
					>
						{copy === "done" && "Copied."}
					</p>
				)}
			</div>
		</>
	);
};

export default Results;
