type Props<Value> = {
	className?: string;
	/** What the choice is about, for screen readers. */
	name: string;
	values: readonly Value[];
	chosen: Value;
	labelOf: (value: Value) => string;
	onChoose: (value: Value) => void;
	/** After a click, but not after the arrow keys. */
	onClicked: () => void;
};

/** The arrow keys send clicks too, but without a mouse button. A finger counts as a mouse. */
const isByMouse = (click: Event) => (click as UIEvent).detail > 0;

/** A row of radio buttons that look like buttons. */
const Choices = <Value extends string | number>({ className, name, values, chosen, labelOf, onChoose, onClicked }: Props<Value>) => (
	<fieldset className={className ? `choices ${className}` : "choices"}>
		<legend>{name}</legend>
		{values.map((value) => (
			<label key={value}>
				<input
					type='radio'
					name={name}
					checked={value === chosen}
					onChange={({ nativeEvent }) => {
						onChoose(value);
						if (isByMouse(nativeEvent)) onClicked();
					}}
					// Pressing the mouse button leaves the focus where it is. Taking it from the text would
					// cancel the run, even for a click on the option that is already chosen.
					onMouseDown={(e) => e.preventDefault()}
					// Also for the option that is already chosen, which does not change.
					onClick={({ nativeEvent }) => isByMouse(nativeEvent) && onClicked()}
				/>
				<span>{labelOf(value)}</span>
			</label>
		))}
	</fieldset>
);

export default Choices;
