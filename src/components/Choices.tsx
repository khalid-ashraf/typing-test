type Props<Value> = {
	/** What the choice is about, for screen readers. */
	name: string;
	values: readonly Value[];
	chosen: Value;
	labelOf: (value: Value) => string;
	onChoose: (value: Value) => void;
	/** After a click, but not after the arrow keys. */
	onClicked: () => void;
};

/** A row of radio buttons that look like buttons. */
const Choices = <Value extends string | number>({ name, values, chosen, labelOf, onChoose, onClicked }: Props<Value>) => (
	<fieldset className='choices'>
		<legend>{name}</legend>
		{values.map((value) => (
			<label key={value}>
				<input
					type='radio'
					name={name}
					checked={value === chosen}
					onChange={() => onChoose(value)}
					// Pressing the mouse button leaves the focus where it is. Taking it from the text would
					// cancel the run, even for a click on the option that is already chosen.
					onMouseDown={(e) => e.preventDefault()}
					// The arrow keys send clicks too, but without a mouse button.
					onClick={(e) => e.detail > 0 && onClicked()}
				/>
				<span>{labelOf(value)}</span>
			</label>
		))}
	</fieldset>
);

export default Choices;
