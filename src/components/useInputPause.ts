import { useLayoutEffect } from "react";

/** In milliseconds. */
const PAUSE = 800;

/** Held down, these would press a button again and again. */
const buttonKeys = new Set(["Enter", " "]);

const keyEvents = ["keydown", "keyup"] as const;
const pointerEvents = ["pointerdown", "pointerup"] as const;
const mouseEvents = ["mousedown", "click"] as const;

/**
 * People are still typing when the time runs out, so a key press or a tap that starts in the first
 * moments of this screen does nothing, however long it lasts. The mouse works at once.
 */
export function useInputPause() {
	useLayoutEffect(() => {
		const shownAt = performance.now();
		const isEarly = ({ timeStamp }: Event) => timeStamp - shownAt < PAUSE;

		/** The keys that are down and may do something. One that was down before the end is not in here. */
		const allowed = new Set<string>();
		const handleKey = (e: KeyboardEvent) => {
			const key = e.code || e.key;
			if (e.type === "keydown" && !e.repeat) {
				const isShortcut = e.ctrlKey || e.altKey || e.metaKey || e.key === "Escape";
				if (isShortcut || !isEarly(e)) allowed.add(key);
				else allowed.delete(key);
			}
			if (!allowed.has(key) || (e.repeat && buttonKeys.has(e.key))) e.preventDefault();
			if (e.type === "keyup") allowed.delete(key);
		};

		/** Which fingers may do something. One that was down before the end is not in here. */
		const presses = new Map<number, boolean>();
		let isAllowed = true;
		const handlePointer = (e: PointerEvent) => {
			if (e.type === "pointerdown") presses.set(e.pointerId, e.pointerType === "mouse" || !isEarly(e));
			isAllowed = presses.get(e.pointerId) ?? false;
		};
		// A tap sends these when the finger is lifted, to whatever is under it then.
		const handleMouse = (e: MouseEvent) => {
			const isFromKey = e.detail === 0;
			if (isFromKey || isAllowed) return;
			e.preventDefault();
			e.stopImmediatePropagation();
		};

		for (const type of pointerEvents) window.addEventListener(type, handlePointer, true);
		for (const type of keyEvents) window.addEventListener(type, handleKey, true);
		for (const type of mouseEvents) window.addEventListener(type, handleMouse, true);
		return () => {
			for (const type of pointerEvents) window.removeEventListener(type, handlePointer, true);
			for (const type of keyEvents) window.removeEventListener(type, handleKey, true);
			for (const type of mouseEvents) window.removeEventListener(type, handleMouse, true);
		};
	}, []);
}
