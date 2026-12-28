import Choice from "./Choice.tsx";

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

/** A row of radio buttons. */
const Choices = <Value extends string | number>({ className, name, values, chosen, labelOf, onChoose, onClicked }: Props<Value>) => (
	<fieldset className={className ? `choices ${className}` : "choices"}>
		<legend>{name}</legend>
		{values.map((value) => (
			<Choice
				key={value}
				type='radio'
				name={name}
				label={labelOf(value)}
				isChosen={value === chosen}
				onChange={() => onChoose(value)}
				onClicked={onClicked}
			/>
		))}
	</fieldset>
);

export default Choices;
