import { useCallback, useEffect, useState } from "react";

/** Theme choice: light, dark ("night studio") or follow the system. Stored per browser. */
export type ThemeChoice = "light" | "dark" | "system";

export const THEME_STORAGE_KEY = "commentvia-theme";

/**
 * Runs in <head> before the first paint (inline script in `root.tsx`), so the page never flashes the wrong theme.
 * Kept as a string: it must not depend on the bundle.
 */
export const themeBootScript = `(function(){try{var c=localStorage.getItem("${THEME_STORAGE_KEY}");var d=c==="dark"||(c!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d);}catch(e){}})();`;

const readChoice = (): ThemeChoice => {
	try {
		const value = localStorage.getItem(THEME_STORAGE_KEY);
		return value === "light" || value === "dark" ? value : "system";
	} catch {
		return "system";
	}
};

const systemDark = () =>
	typeof matchMedia === "function" &&
	matchMedia("(prefers-color-scheme: dark)").matches;

const apply = (choice: ThemeChoice) => {
	const dark = choice === "dark" || (choice === "system" && systemDark());
	document.documentElement.classList.toggle("dark", dark);
};

export function useTheme() {
	const [choice, setChoice] = useState<ThemeChoice>(() =>
		typeof window === "undefined" ? "system" : readChoice(),
	);

	useEffect(() => {
		apply(choice);
		if (choice !== "system") return;
		const media = matchMedia("(prefers-color-scheme: dark)");
		const onChange = () => apply("system");
		media.addEventListener("change", onChange);
		return () => media.removeEventListener("change", onChange);
	}, [choice]);

	const update = useCallback((next: ThemeChoice) => {
		try {
			if (next === "system") localStorage.removeItem(THEME_STORAGE_KEY);
			else localStorage.setItem(THEME_STORAGE_KEY, next);
		} catch {
			// Private mode: the choice lasts for this page only.
		}
		setChoice(next);
	}, []);

	return { choice, setChoice: update };
}
