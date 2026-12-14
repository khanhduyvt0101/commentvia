import { expect, test } from "bun:test";
import {
	colors,
	contrastRatio,
	cssVariables,
	textPairs,
	type Theme,
} from "../lib/design-tokens.ts";

// Accessibility (design-spec §2.1, §7): every declared text pair passes WCAG AA for body text.
test("every text pair is at least 4.5:1 in light and dark", () => {
	const failures: string[] = [];
	for (const theme of ["light", "dark"] as Theme[]) {
		for (const [text, background] of textPairs) {
			const ratio = contrastRatio(
				colors[theme][text],
				colors[theme][background],
			);
			if (ratio < 4.5) {
				failures.push(`${theme} ${text}/${background} ${ratio.toFixed(2)}`);
			}
		}
	}
	expect(failures).toEqual([]);
});

test("contrast math matches known values; both themes declare the same variables", () => {
	expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
	expect(contrastRatio("#FFFFFF", "#A800B7")).toBeCloseTo(
		contrastRatio("#A800B7", "#FFFFFF"),
		10,
	);
	expect(Object.keys(cssVariables("light"))).toEqual(
		Object.keys(cssVariables("dark")),
	);
	expect(cssVariables("light")["--ink-muted"]).toBe("#6B6672");
	expect(cssVariables("dark")["--fail-ink"]).toBe("#FF8A80");
});
