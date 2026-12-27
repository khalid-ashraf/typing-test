import { type ChangeEvent, type KeyboardEvent, type RefObject, useEffect, useEffectEvent, useRef } from "react";
import { backspacesForWord, type KeyPress, type Run } from "../engine/run.ts";

type Props = {
	fieldRef: RefObject<HTMLInputElement | null>;
	run: Run;
	onKeys: (keys: KeyPress[]) => void;
	onFocusChange: (hasFocus: boolean) => void;
};

/** Changes that are not typing. */
const blocked = new Set([
	"insertFromPaste",
	"insertFromPasteAsQuotation",
	"insertFromDrop",
	"insertFromYank",
	"insertLineBreak",
	"insertParagraph",
	"deleteByCut",
	"deleteByDrag",
	"historyUndo",
	"historyRedo",
]);

/** What a browser deletes as one word stops at a hyphen, so the game does it itself. */
const deletesWord = new Set(["deleteWordBackward", "deleteSoftLineBackward", "deleteHardLineBackward"]);

const backspaces = (count: number) => Array<string>(count).fill("Backspace");

/**
 * The invisible field over the text. It has one row, so its own cursor stays in the middle of the
 * box, and the browser never has to scroll the page to show it. It turns every change into key
 * presses, and then shows what they led to.
 */
const TypingField = ({ fieldRef, run, onKeys, onFocusChange }: Props) => {
	const lastKey = useRef<KeyPress | null>(null);
	const isComposing = useRef(false);

	const typed = run.typed.join(" ");

	/** Typing always goes on at the end, also after Home, an arrow key, a click or a selection. */
	const moveToEnd = () => {
		const field = fieldRef.current!;
		const { length } = field.value;
		// An on-screen keyboard would lose the word it is working on.
		if (isComposing.current || (field.selectionStart === length && field.selectionEnd === length)) return;
		field.setSelectionRange(length, length);
	};

	const press = (keys: string[], timeStamp: number) => {
		// The key press has the exact time, but on-screen keyboards, dictation and the emoji panel do
		// not always send one. Then the last key can be an old one that wrote nothing, such as Shift.
		const pressed = lastKey.current;
		lastKey.current = null;
		const time = pressed && keys.every((key) => key === pressed.key) ? pressed.time : timeStamp;
		onKeys(keys.map((key) => ({ key, time })));
	};

	const handleKeyDown = (e: KeyboardEvent) => {
		moveToEnd();
		// A key that is held down writes one letter. Backspace may go on.
		if (e.repeat && e.key.length === 1) e.preventDefault();
		else lastKey.current = { key: e.key, time: e.timeStamp };
	};

	const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
		const { value } = e.target;
		let same = 0;
		while (same < typed.length && typed[same] === value[same]) same++;
		press([...backspaces(typed.length - same), ...value.slice(same)], e.timeStamp);
	};

	const handleBeforeInput = useEffectEvent((e: InputEvent) => {
		if (blocked.has(e.inputType)) {
			e.preventDefault();
		} else if (deletesWord.has(e.inputType)) {
			e.preventDefault();
			press(backspaces(backspacesForWord(run)), e.timeStamp);
		}
	});
	const handleSelection = useEffectEvent(moveToEnd);

	useEffect(() => {
		const field = fieldRef.current!;
		// React's own onBeforeInput does not say what kind of change it is.
		const beforeInput = (e: InputEvent) => handleBeforeInput(e);
		const selectionChange = () => handleSelection();
		field.addEventListener("beforeinput", beforeInput);
		document.addEventListener("selectionchange", selectionChange);
		return () => {
			field.removeEventListener("beforeinput", beforeInput);
			document.removeEventListener("selectionchange", selectionChange);
		};
	}, [fieldRef]);

	return (
		<input
			ref={fieldRef}
			type='text'
			className='field'
			aria-label='Type the text here'
			value={typed}
			onChange={handleChange}
			onKeyDown={handleKeyDown}
			onCompositionStart={() => (isComposing.current = true)}
			onCompositionEnd={() => (isComposing.current = false)}
			onFocus={() => onFocusChange(true)}
			onBlur={() => onFocusChange(false)}
			autoComplete='off'
			spellCheck={false}
			autoCapitalize='none'
		/>
	);
};

export default TypingField;
