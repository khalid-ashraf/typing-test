import { useState } from "react";
import "./App.css";

import Navbar from "./components/Navbar";
import Testbar from "./components/Testbar";

const App = () => {
	const [personalBest, setPersonalBest] = useState(0);

	return (
		<div className='flex flex-col items-center w-full'>
			<Navbar personalBest={personalBest} />
			<Testbar />
		</div>
	);
};

export default App;
