import TestControls from "./TestControls";
import TestStats from "./TestStats";

const Testbar = () => {
	return (
		<>
			<div className='testbar flex items-center justify-between w-full'>
				<TestStats />
				<TestControls />
			</div>

			<div className='w-full border border-neutral-700 my-4' />
		</>
	);
};
export default Testbar;
