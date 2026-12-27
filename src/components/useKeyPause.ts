import { useLayoutEffect } from "react";

/** In milliseconds. */
const PAUSE = 800;

/** Held down, these would press a button again and again. */
const buttonKeys = new Set(["Enter", " "]);

/**
 * People are still typing when the time runs out, so a key press that starts in the first moments
 * of this screen does nothing, however long it is held. The mouse and touch work at once.
 */
export function useKeyPause() {
	useLayoutEffect(() => {
		const shownAt = performance.now();
		/** The keys that are down and may do something. One that was down before the end is not in here. */
		const allowed = new Set<string>();

		const handleKey = (e: KeyboardEvent) => {
			const key = e.code || e.key;
			if (e.type === "keydown" && !e.repeat) {
				const isShortcut = e.ctrlKey || e.altKey || e.metaKey || e.key === "Escape";
				if (isShortcut || e.timeStamp - shownAt >= PAUSE) allowed.add(key);
				else allowed.delete(key);
			}
			if (!allowed.has(key) || (e.repeat && buttonKeys.has(e.key))) e.preventDefault();
			if (e.type === "keyup") allowed.delete(key);
		};

		for (const type of ["keydown", "keyup"] as const) window.addEventListener(type, handleKey, true);
		return () => {
			for (const type of ["keydown", "keyup"] as const) window.removeEventListener(type, handleKey, true);
		};
	}, []);
}
