import type { Result } from "../result.ts";
import Stat from "./Stat.tsx";

/**
 * The verdict and the main numbers. The element is there from the start, because screen readers
 * only announce what changes inside an element they already know.
 */
const Summary = ({ result }: { result?: Result }) => (
	<div
		role='status'
		className='summary'
	>
		{result && (
			<>
				<p className='verdict'>{result.verdict}</p>
				<p className='stats'>
					<Stat
						value={result.wpm}
						name='WPM'
					/>{" "}
					<Stat
						value={`${result.accuracy}%`}
						name='accuracy'
					/>
				</p>
			</>
		)}
	</div>
);

export default Summary;
