type Props = {
	className?: string;
	type: "radio" | "checkbox";
	/** The group of a radio button. */
	name?: string;
	label: string;
	isChosen: boolean;
	onChange: () => void;
	/** After a click, but not after a key. */
	onClicked: () => void;
};

/** Keys send clicks too, but without a mouse button. A finger counts as a mouse. */
const isByMouse = (click: Event) => (click as UIEvent).detail > 0;

/** A radio button or a checkbox that looks like a button. */
const Choice = ({ className, type, name, label, isChosen, onChange, onClicked }: Props) => (
	<label className={className ? `choice ${className}` : "choice"}>
		<input
			type={type}
			name={name}
			checked={isChosen}
			onChange={({ nativeEvent }) => {
				onChange();
				if (isByMouse(nativeEvent)) onClicked();
			}}
			// Pressing the mouse button leaves the focus where it is. Taking it from the text would
			// cancel the run, even for a click on the option that is already chosen.
			onMouseDown={(e) => e.preventDefault()}
			// Also for the option that is already chosen, which does not change.
			onClick={({ nativeEvent }) => isByMouse(nativeEvent) && onClicked()}
		/>
		<span>{label}</span>
	</label>
);

export default Choice;
