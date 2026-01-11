import Button from "./Button";

type Props = {
	difficulty: "easy" | "medium" | "hard";
	onDifficultyChange: (difficulty: "easy" | "medium" | "hard") => void;
};

const TestControls = ({ difficulty, onDifficultyChange }: Props) => {
	return (
		<div className='flex items-center'>
			<div className='difficulty flex items-center gap-2 text-neutral-400 pr-3'>
				<p>Difficulty: </p>
				<Button
					type='outline'
					selected={difficulty === "easy"}
					onClick={() => onDifficultyChange("easy")}
				>
					Easy
				</Button>
				<Button
					type='outline'
					selected={difficulty === "medium"}
					onClick={() => onDifficultyChange("medium")}
				>
					Medium
				</Button>
				<Button
					type='outline'
					selected={difficulty === "hard"}
					onClick={() => onDifficultyChange("hard")}
				>
					Hard
				</Button>
			</div>
		</div>
	);
};
export default TestControls;
