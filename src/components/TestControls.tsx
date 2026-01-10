import Button from "./Button";

const TestControls = () => {
	return (
		<div className='flex items-center'>
			<div className='difficulty flex items-center gap-2 text-neutral-400 pr-3 border-r border-neutral-700'>
				<p>Difficulty: </p>
				<Button
					type='outline'
					selected={true}
				>
					Easy
				</Button>
				<Button type='outline'>Medium</Button>
				<Button type='outline'>Hard</Button>
			</div>

			<div className='mode flex items-center  gap-2 text-neutral-400 pl-2'>
				<p>Mode: </p>
				<Button type='outline'>Timed(60s)</Button>
				<Button type='outline'>Passage</Button>
			</div>
		</div>
	);
};
export default TestControls;
