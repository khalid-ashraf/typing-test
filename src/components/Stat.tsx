type Props = { value: number | string; name: string; isNew?: boolean };

/** A number with its name, such as "84 WPM". */
const Stat = ({ value, name, isNew }: Props) => (
	<span className={isNew ? "stat new" : "stat"}>
		<strong>{value}</strong> {name}
	</span>
);

export default Stat;
