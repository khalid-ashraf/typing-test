import TestControls from "./TestControls";
import TestStats from "./TestStats";

type Props = {
	wpm: number;
	accuracy: number;
	time: number;
	difficulty: "easy" | "medium" | "hard";
	onDifficultyChange: (difficulty: "easy" | "medium" | "hard") => void;
};

const Testbar = ({ wpm, accuracy, time, difficulty, onDifficultyChange }: Props) => {
	return (
		<>
			<div className='testbar flex items-center justify-between w-full'>
				<TestStats
					wpm={wpm}
					accuracy={accuracy}
					time={time}
				/>
				<TestControls
					difficulty={difficulty}
					onDifficultyChange={onDifficultyChange}
				/>
			</div>

			<div className='w-full border border-neutral-700 my-4' />
		</>
	);
};
export default Testbar;
