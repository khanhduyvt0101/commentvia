/**
 * The relay dot (design-spec §1 motion grammar) for the upgrade success state: a dot travels from `from` into the
 * top bar's plan pill (`[data-plan-pill]`), which then pops (scale, 240 ms). WAAPI only; under reduced motion it
 * does nothing and the pill simply shows "Pro".
 */
import { prefersReducedMotion } from "./tokens";

export const relayIntoPlanPill = (from: Element | null): void => {
	if (typeof document === "undefined" || prefersReducedMotion()) return;
	const pill = document.querySelector<HTMLElement>("[data-plan-pill]");
	if (!pill) return;
	const target = pill.getBoundingClientRect();
	const start = from?.getBoundingClientRect() ?? {
		left: window.innerWidth / 2,
		top: window.innerHeight / 2,
		width: 0,
		height: 0,
	};
	const dot = document.createElement("span");
	dot.setAttribute("aria-hidden", "true");
	Object.assign(dot.style, {
		position: "fixed",
		left: "0px",
		top: "0px",
		width: "12px",
		height: "12px",
		borderRadius: "999px",
		background: "var(--accent-fill)",
		zIndex: "100",
		pointerEvents: "none",
	});
	document.body.append(dot);
	const x0 = start.left + start.width / 2 - 6;
	const y0 = start.top + start.height / 2 - 6;
	const x1 = target.left + target.width / 2 - 6;
	const y1 = target.top + target.height / 2 - 6;
	// A curved path: the midpoint lifts above the straight line.
	const xm = (x0 + x1) / 2;
	const ym = Math.min(y0, y1) - 80;
	const travel = dot.animate(
		[
			{ transform: `translate(${x0}px, ${y0}px) scale(1)` },
			{ transform: `translate(${xm}px, ${ym}px) scale(1.1)`, offset: 0.5 },
			{ transform: `translate(${x1}px, ${y1}px) scale(0.6)`, opacity: 0.4 },
		],
		{ duration: 520, easing: "cubic-bezier(.65,0,.35,1)", fill: "forwards" },
	);
	travel.onfinish = () => {
		dot.remove();
		pill.animate(
			[
				{ transform: "scale(1)" },
				{ transform: "scale(1.18)" },
				{ transform: "scale(1)" },
			],
			{ duration: 240, easing: "cubic-bezier(.3,1.4,.5,1)" },
		);
	};
};
