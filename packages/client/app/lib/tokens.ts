/**
 * Design-spec §2.1 token classes for the rule editor, connections and account screens. Every class maps to a theme
 * colour declared once in `app.css` (`--color-paper`, `--color-ink`, ... and `.cv-card`), so the screens follow
 * light/dark in one place. Literal class strings: Tailwind scans this file.
 */
export const tk = {
	paper: "bg-paper",
	raised: "bg-raised",
	ink: "text-ink",
	muted: "text-ink-muted",
	line: "border-line",
	accentText: "text-brand",
	accentFill: "bg-brand-fill text-on-accent",
	accentSoft: "bg-brand-soft",
	okInk: "text-ok-ink",
	okFill: "bg-ok",
	heldInk: "text-held-ink",
	failInk: "text-fail-ink",
	queued: "bg-queued",
	/** Card: 20 px radius, shadow in light, 1 px line in dark (§2.1, `.cv-card` in app.css). */
	card: "cv-card",
	/** Focus ring 2 px accent + 2 px offset (§7). */
	focus:
		"outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-paper",
	control:
		"rounded-[12px] border border-line bg-raised text-ink placeholder:text-ink-muted",
} as const;

/** Reduced motion: JS-driven animations render their end state (§2.4). */
export const prefersReducedMotion = () =>
	typeof window !== "undefined" &&
	window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
