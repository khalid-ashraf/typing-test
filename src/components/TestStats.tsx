const TestStats = ({ wpm = 0, accuracy = 100, time = 60 }) => {
	return (
		<div className='testbar flex items-center justify-between w-full'>
			<div className='flex items-baseline'>
				<p className='text-neutral-400 border-r border-neutral-700 pr-4'>
					WPM: <span className='font-bold text-lg text-white p-2'>{wpm}</span>
				</p>
				<p className='text-neutral-400 border-r border-neutral-700 px-4'>
					Accuracy: <span className='font-bold text-lg text-white p-2'>{accuracy}%</span>
				</p>
				<p className='text-neutral-400 px-4 '>
					Time: <span className='font-bold text-lg text-white p-2'>{time}s</span>
				</p>
			</div>
		</div>
	);
};
export default TestStats;
