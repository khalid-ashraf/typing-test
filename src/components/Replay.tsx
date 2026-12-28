import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { nextKeyTime, playOn, rewind } from "../engine/replay.ts";
import { elapsed } from "../engine/run.ts";
import { score, shown } from "../engine/score.ts";
import type { Result } from "../result.ts";
import Numbers from "./Numbers.tsx";
import Passage from "./Passage.tsx";
import { useTimeline } from "./useTimeline.ts";

type Props = {
	result: Result;
	/** What is told to screen readers. Here it is only shown. */
	message: string;
	isOver: boolean;
	/** When the last moment of the run shows. */
	onOver: () => void;
	onBack: () => void;
};

const SECOND = 1000;

/** The run again, in real time, on a screen that looks like the one for typing. */
const Replay = ({ result: { run, wpm, accuracy }, message, isOver, onOver, onBack }: Props) => {
	const [{ replay, seconds, speed }, setMoment] = useState(() => ({ replay: playOn(rewind(run), run, 0), seconds: 0, speed: 0 }));
	/** When the replay would have started if it had never paused. Undefined during a pause. */
	const [start, setStart] = useState<number | undefined>(() => performance.now());
	const pausedAt = useRef(0);
	const backRef = useRef<HTMLButtonElement>(null);

	useLayoutEffect(() => backRef.current!.focus({ preventScroll: true }), []);

	const speedAt = (second: number) =>
		shown(score(playOn(replay, run, second * SECOND), run.keys[0].time + second * SECOND)).wpm;

	useTimeline(start, (now) => {
		const end = elapsed(run, Infinity);
		const time = Math.min(now, end);
		const nextReplay = playOn(replay, run, time);
		const second = Math.floor(time / SECOND);
		setMoment({
			replay: nextReplay,
			seconds: second,
			// Once a second, as in the run.
			speed: second === seconds ? speed : speedAt(second),
		});
		if (time < end) return Math.min(end, nextKeyTime(nextReplay, run), (second + 1) * SECOND);
		onOver();
		return Infinity;
	});

	const pauseOrGoOn = useEffectEvent(() => {
		if (document.hidden && start !== undefined) {
			pausedAt.current = performance.now() - start;
			setStart(undefined);
		} else if (!document.hidden && start === undefined) {
			setStart(performance.now() - pausedAt.current);
		}
	});
	useEffect(() => {
		const listener = () => pauseOrGoOn();
		document.addEventListener("visibilitychange", listener);
		return () => document.removeEventListener("visibilitychange", listener);
	}, []);

	return (
		<div className='screen'>
			<Numbers
				run={replay}
				seconds={seconds}
				wpm={isOver ? wpm : speed}
				isOver={isOver}
			>
				{isOver && <p className='accuracy'>{accuracy}% accuracy</p>}
			</Numbers>
			<div className='box'>
				<Passage
					words={replay.words}
					typed={replay.typed}
					isWaiting={false}
				/>
			</div>
			<footer>
				<p aria-hidden>{message}</p>
				<button
					ref={backRef}
					type='button'
					// Leaves the focus on the options. Without it there, a low window changes its layout, and
					// the button would move away before the click.
					onMouseDown={(e) => e.preventDefault()}
					onClick={onBack}
				>
					Back to results
				</button>
			</footer>
		</div>
	);
};

export default Replay;
