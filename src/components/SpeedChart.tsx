import { mistakePoints, type Point, speedPoints } from "../engine/chart.ts";
import type { Run } from "../engine/run.ts";

const Cross = ({ x, y }: { x: string; y: string }) => (
	<svg
		x={x}
		y={y}
		className='cross'
	>
		<path d='M-4-4 4 4M-4 4 4-4' />
	</svg>
);

/** The raw speed over the run as a line, with a cross at each mistake. */
const SpeedChart = ({ run }: { run: Run }) => {
	const points = speedPoints(run);
	const mistakes = mistakePoints(run, points);
	const length = points[points.length - 1].time;
	const speeds = points.map(({ raw }) => Math.round(raw));
	// Not Math.max(...): a run without a clock can have more points than a function takes.
	const top = points.reduce((highest, { raw }) => Math.max(highest, raw), 0);
	const highest = Math.round(top);

	/** In percent of the chart, from its top left. */
	const placeOf = ({ time, raw }: Point) => ({
		x: length > 0 ? (time / length) * 100 : 0,
		y: top > 0 ? 100 - (raw / top) * 100 : 100,
	});
	const line = points.map(placeOf).map(({ x, y }) => `${x} ${y}`);

	const count = mistakes.length === 1 ? "1 mistake" : `${mistakes.length || "No"} mistakes`;
	const description =
		`Raw speed: ${speeds[0]} WPM at the start, ${highest} WPM at its highest and ` +
		`${speeds[speeds.length - 1]} WPM at the end. ${count}.`;

	return (
		// Read as one picture, so its parts are hidden from screen readers.
		<div
			className='chart'
			role='img'
			aria-label={description}
		>
			<p aria-hidden>Raw speed, up to {highest} WPM</p>
			<svg
				className='plot'
				aria-hidden
			>
				{mistakes.map(placeOf).map(({ x, y }, i) => (
					<Cross
						key={i}
						x={`${x}%`}
						y={`${y}%`}
					/>
				))}
				{/* After the crosses, so that many of them do not hide it. */}
				<svg
					viewBox='0 0 100 100'
					preserveAspectRatio='none'
				>
					{/* Ends at the right edge, also when the run has only one point. */}
					<path
						className='line'
						d={`M${line.join("L")}H100`}
					/>
				</svg>
			</svg>
			<p aria-hidden>
				<span>0s</span>
				{mistakes.length > 0 && (
					<span>
						<svg className='sample'>
							<Cross
								x='50%'
								y='50%'
							/>
						</svg>{" "}
						Mistake
					</span>
				)}
				<span>{Math.round(length / 100) / 10}s</span>
			</p>
		</div>
	);
};

export default SpeedChart;
