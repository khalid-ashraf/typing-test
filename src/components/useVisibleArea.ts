import { useEffect, useState } from "react";

/**
 * Below this height, not everything fits. On a wide screen, the options take one row instead of two.
 * Both are the heights of the layout in styles.css.
 */
const fullHeight = () => (matchMedia("(min-width: 640px)").matches ? 479 : 521);

function readArea() {
	// On an iPhone, the keyboard covers the page, and the browser may push the page up under it.
	// Only this says which part of the page can still be seen. Zooming in with two fingers makes
	// that part smaller too, but the layout must not follow it.
	const { height, scale, offsetTop } = window.visualViewport ?? { height: window.innerHeight, scale: 1, offsetTop: 0 };
	const visible = Math.round(height * scale);
	return { height: visible, top: scale === 1 ? offsetTop : 0, isLow: visible < fullHeight() };
}

/** The part of the page that is not under an on-screen keyboard, in pixels. */
export function useVisibleArea() {
	const [area, setArea] = useState(readArea);
	useEffect(() => {
		const update = () => setArea(readArea());
		const viewport = window.visualViewport;
		window.addEventListener("resize", update);
		viewport?.addEventListener("resize", update);
		viewport?.addEventListener("scroll", update);
		return () => {
			window.removeEventListener("resize", update);
			viewport?.removeEventListener("resize", update);
			viewport?.removeEventListener("scroll", update);
		};
	}, []);
	return area;
}
