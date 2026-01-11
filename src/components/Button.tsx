import { type ReactNode } from "react";

type Props = {
	children: ReactNode;
	type?: "default" | "outline";
	selected?: boolean;
	onClick?: () => void;
};

const Button = ({ children, type = "default", selected = false, onClick }: Props) => {
	const baseClasses = "px-2 py-0.5 rounded-lg transition-all whitespace-nowrap";
	let buttonClasses = "";

	if (type === "outline") {
		buttonClasses = `${baseClasses} border text-sm ${
			selected
				? "border-blue-400 text-blue-400"
				: "border-neutral-700 text-white hover:border-blue-400"
		}`;
	} else {
		buttonClasses = `${baseClasses} text-neutral-400 hover:text-white`;
	}

	return (
		<button
			className={buttonClasses}
			onClick={onClick}
		>
			{children}
		</button>
	);
};
export default Button;
