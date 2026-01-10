type Props = {
	personalBest: number;
};

const Navbar = ({ personalBest }: Props) => {
	return (
		<nav className='flex items-center justify-between w-full mb-14'>
			<h1 className='font-bold text-2xl'>Typing Test</h1>
			<p>
				<span className='text-neutral-400'>Personal Best:</span>{" "}
				{personalBest === 0 ? "--" : <span className='font-bold'>{personalBest}</span>} WPM
			</p>
		</nav>
	);
};

export default Navbar;
