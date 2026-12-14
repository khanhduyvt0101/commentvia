import { useEffect, useState } from "react";

const subscribeMedia = (
	query: string,
	onChange: (matches: boolean) => void,
) => {
	const media = matchMedia(query);
	const listener = () => onChange(media.matches);
	media.addEventListener("change", listener);
	return () => media.removeEventListener("change", listener);
};

/** True while the media query matches (false before mount). */
export function useMediaQuery(query: string): boolean {
	const [matches, setMatches] = useState(
		() => typeof window !== "undefined" && matchMedia(query).matches,
	);
	useEffect(() => {
		setMatches(matchMedia(query).matches);
		return subscribeMedia(query, setMatches);
	}, [query]);
	return matches;
}

/** Spec §2.4: every JS-driven animation checks this and renders the end state. */
export const useReducedMotion = () =>
	useMediaQuery("(prefers-reduced-motion: reduce)");

/** Desktop breakpoint of the shell (rail instead of the bottom tab bar). */
export const useIsDesktop = () => useMediaQuery("(min-width: 1024px)");
