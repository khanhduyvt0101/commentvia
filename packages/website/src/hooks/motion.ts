import { type RefObject, useEffect, useState } from "react";

export const reducedMotion = () =>
	typeof window !== "undefined" &&
	window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Tracks whether an element is on screen. While it is visible and the tab is not hidden the element carries
 * `data-playing="true"`, else `"false"`: CSS pauses its animations on `"false"` (design spec §2.4).
 * Returns true once the element has been `threshold` visible (stays true).
 */
export function useInView(
	ref: RefObject<HTMLElement | null>,
	threshold = 0.4,
): boolean {
	const [seen, setSeen] = useState(false);
	useEffect(() => {
		const element = ref.current;
		if (!element) return;
		let visible = false;
		const sync = () => {
			element.dataset.playing = String(visible && !document.hidden);
		};
		const observer = new IntersectionObserver(
			(entries) => {
				const entry = entries[entries.length - 1];
				if (!entry) return;
				visible = entry.isIntersecting;
				if (entry.intersectionRatio >= threshold) setSeen(true);
				sync();
			},
			{ threshold: [0, threshold] },
		);
		observer.observe(element);
		document.addEventListener("visibilitychange", sync);
		return () => {
			observer.disconnect();
			document.removeEventListener("visibilitychange", sync);
		};
	}, [ref, threshold]);
	return seen;
}

/**
 * A clock for JS-driven animation that only runs while `element` is playing (on screen, tab visible): calls
 * `frame(elapsedMs)` each animation frame until it returns false. Returns a stop function.
 */
export function runClock(
	element: HTMLElement,
	frame: (elapsed: number) => boolean,
): () => void {
	let elapsed = 0;
	let last = performance.now();
	let id = 0;
	const tick = (now: number) => {
		if (element.dataset.playing !== "false" && !document.hidden) {
			elapsed += Math.min(now - last, 64);
		}
		last = now;
		if (frame(elapsed)) id = requestAnimationFrame(tick);
	};
	id = requestAnimationFrame(tick);
	return () => cancelAnimationFrame(id);
}

export const easeOutQuart = (x: number) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 4;

/** Sets the text of an element's first text node (React keeps owning the node). */
export function setText(element: HTMLElement | null, text: string) {
	const node = element?.firstChild;
	if (node && node.nodeType === Node.TEXT_NODE) node.nodeValue = text;
}

/**
 * Counts `element`'s number up from 0 to `target` once `active` turns true (pausable, reduced-motion aware: the
 * prerendered text already shows the end value, so nothing happens under reduced motion).
 */
export function useCountUp(
	ref: RefObject<HTMLElement | null>,
	target: number,
	active: boolean,
	format: (value: number) => string,
	duration = 1200,
) {
	useEffect(() => {
		const element = ref.current;
		if (!active || !element || reducedMotion()) return;
		const host = (element.closest("[data-playing]") as HTMLElement) ?? element;
		return runClock(host, (elapsed) => {
			const progress = easeOutQuart(elapsed / duration);
			setText(element, format(Math.round(target * progress)));
			return progress < 1;
		});
	}, [ref, target, active, format, duration]);
}
