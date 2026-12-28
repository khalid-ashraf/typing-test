import { type KeyboardEvent, type RefObject, useEffect, useEffectEvent, useLayoutEffect, useRef } from "react";
import { keysBetween, toPlain } from "../engine/input.ts";
import { backspacesForWord, isOver, type KeyPress, lockedLength, pressKey, type Run } from "../engine/run.ts";

type Props = {
	fieldRef: RefObject<HTMLInputElement | null>;
	run: Run;
	onKeys: (keys: KeyPress[]) => void;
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

/** These have nothing to do here, but a browser may scroll the page with them. */
const scrollKeys = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "PageUp", "PageDown", "Home", "End"]);

/**
 * On-screen keyboards select a word and replace it in the next moment. Only a selection that is
 * still there after this many milliseconds was made by the visitor.
 */
const SELECTION_PAUSE = 200;

/** On-screen keyboards send key presses that do not say which key it was. */
const isRealKey = ({ key, keyCode }: KeyboardEvent) => key !== "Unidentified" && keyCode !== 229;

/**
 * The invisible field over the text. It has one row, so its own cursor stays in the middle of the
 * box, and the browser never has to scroll the page to show it. It turns every change into key
 * presses, and then shows what they led to.
 */
const TypingField = ({ fieldRef, run, onKeys }: Props) => {
	const lastKey = useRef<KeyPress | null>(null);
	/** What stood in the field after the last change. */
	const lastValue = useRef("");
	const isComposing = useRef(false);
	const selectionTimer = useRef(0);

	const typed = run.typed.join(" ");

	/**
	 * Shows what counts, if something else stands in the field, such as a second space. Writing to the
	 * field makes an on-screen keyboard lose the word it is working on, so this waits for its end.
	 */
	const show = () => {
		const field = fieldRef.current!;
		// The plain text is the same with a curly quote, which can stay, and with an emoji, which cannot.
		const isShown = toPlain(field.value) === typed && field.value.length === typed.length;
		if (!isComposing.current && !isShown) field.value = typed;
		lastValue.current = field.value;
	};
	useLayoutEffect(() => {
		isComposing.current = false; // A new text does not wait for the end of a word
	}, [run.words]);
	useLayoutEffect(show);

	const isAtEnd = () => {
		const { selectionStart, value } = fieldRef.current!;
		return selectionStart === value.length;
	};
	/** Typing always goes on at the end, also after a click or a selection. */
	const moveToEnd = () => {
		const { length } = fieldRef.current!.value;
		if (!isComposing.current && !isAtEnd()) fieldRef.current!.setSelectionRange(length, length);
	};
	const moveToEndSoon = () => {
		clearTimeout(selectionTimer.current);
		if (isAtEnd()) return;
		selectionTimer.current = setTimeout(moveToEnd, SELECTION_PAUSE);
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
		if (isRealKey(e)) moveToEnd();
		// Alt and Cmd with an arrow go back a page.
		if (scrollKeys.has(e.key) && !e.altKey && !e.metaKey) e.preventDefault();
		// A key that is held down writes one letter. Backspace may go on.
		if (e.repeat && e.key.length === 1) e.preventDefault();
		else lastKey.current = { key: e.key, time: e.timeStamp };
	};

	const handleChange = ({ timeStamp }: { timeStamp: number }) => {
		const before = toPlain(lastValue.current);
		const after = toPlain(fieldRef.current!.value);
		lastValue.current = fieldRef.current!.value;
		const keys = keysBetween(before, after, before === typed ? lockedLength(run) : 0);
		if (keys.length > 0) press(keys, timeStamp);
		else show();
	};

	const handleBeforeInput = useEffectEvent((e: InputEvent) => {
		if (blocked.has(e.inputType)) {
			e.preventDefault();
		} else if (deletesWord.has(e.inputType) && e.cancelable) {
			e.preventDefault();
			press(Array<string>(backspacesForWord(run)).fill("Backspace"), e.timeStamp);
		} else if (e.inputType === "insertText" && e.data && e.cancelable && isAtEnd()) {
			// The field goes away at the end of the run. The browser would then go on with the key: it
			// scrolls the page with Space, and scrolls to the focused button after a letter.
			const keys = [...toPlain(e.data)];
			const end = keys.map((key) => ({ key, time: e.timeStamp })).reduce(pressKey, run);
			if (!isOver(end, e.timeStamp)) return;
			e.preventDefault();
			press(keys, e.timeStamp);
		}
	});
	const handleSelection = useEffectEvent(moveToEndSoon);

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
			clearTimeout(selectionTimer.current);
		};
	}, [fieldRef]);

	return (
		<input
			ref={fieldRef}
			type='text'
			className='field'
			aria-label='Type the text here'
			onChange={handleChange}
			onKeyDown={handleKeyDown}
			onKeyUp={(e) => isRealKey(e) && moveToEnd()}
			onCompositionStart={() => (isComposing.current = true)}
			onCompositionEnd={(e) => {
				isComposing.current = false;
				handleChange(e);
				moveToEndSoon();
			}}
			autoComplete='off'
			autoCorrect='off'
			autoCapitalize='none'
			spellCheck={false}
		/>
	);
};

export default TypingField;
