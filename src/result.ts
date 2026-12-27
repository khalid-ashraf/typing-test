import type { Run } from "./engine/run.ts";

/** What the results screen shows. Worked out once, at the end of the run, so that it never changes. */
export interface Result {
	run: Run;
	wpm: number;
	raw: number;
	accuracy: number;
	/** The best after this run, or 0 if there is none. */
	best: number;
	/** Whether the run beat an earlier best. */
	isNewBest: boolean;
	verdict: string;
}
