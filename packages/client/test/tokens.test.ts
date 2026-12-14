import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { cssVariables } from "@commentvia/util/design-tokens";

// One colour source (spec §2.1): app.css must declare exactly the values of `@commentvia/util/design-tokens`, so the
// contrast-tested pairs are the ones users see.
const css = readFileSync(new URL("../app/app.css", import.meta.url), "utf8");

const block = (selector: string) => {
	const start = css.indexOf(`${selector} {`);
	expect(start).toBeGreaterThanOrEqual(0);
	return css.slice(start, css.indexOf("\n}", start));
};

describe("app.css tokens", () => {
	for (const [theme, selector] of [
		["light", ":root"],
		["dark", ".dark"],
	] as const) {
		test(`${theme} declares every design token with its value`, () => {
			const body = block(selector).toLowerCase();
			for (const [name, value] of Object.entries(cssVariables(theme))) {
				expect(body).toContain(`${name}: ${value.toLowerCase()};`);
			}
		});
	}

	test("brand fill is #A800B7 in both themes", () => {
		expect(block(":root").toLowerCase()).toContain("--primary: #a800b7;");
		expect(block(".dark").toLowerCase()).toContain("--primary: #a800b7;");
	});
});

// Every locale the app offers has the same keys as English (no missing or broken keys in any language).
describe("locales", () => {
	const keys = (node: unknown, prefix = ""): string[] =>
		node && typeof node === "object"
			? Object.entries(node as Record<string, unknown>).flatMap(
					([key, value]) => keys(value, `${prefix}${key}.`),
				)
			: [prefix.slice(0, -1)];
	const load = (language: string) =>
		JSON.parse(
			readFileSync(
				new URL(`../app/locales/${language}/translation.json`, import.meta.url),
				"utf8",
			),
		);
	const english = keys(load("en")).sort();

	const languages = readdirSync(new URL("../app/locales/", import.meta.url));
	test("all ten app languages are present", () => {
		expect(languages.sort()).toEqual([
			"ar",
			"de",
			"en",
			"es",
			"fr",
			"hi",
			"ja",
			"pt",
			"vi",
			"zh",
		]);
	});

	for (const language of languages) {
		test(`${language} has every English key, none empty`, () => {
			const data = load(language);
			// Plural forms differ per language (CLDR): Arabic adds _zero/_two/_few/_many, Spanish/French/Portuguese
			// _many. Those extra forms are fine when English has the same base key with `_other`.
			const plural = /_(zero|one|two|few|many|other)$/;
			const own = keys(data).filter(
				(key) =>
					english.includes(key) ||
					!plural.test(key) ||
					!english.includes(key.replace(plural, "_other")),
			);
			expect(own.sort()).toEqual(english);
			const empty = english.filter((key) => {
				const value: unknown = key
					.split(".")
					.reduce<unknown>(
						(node, part) =>
							(node as Record<string, unknown> | undefined)?.[part],
						data,
					);
				return typeof value !== "string" || value.trim() === "";
			});
			expect(empty).toEqual([]);
		});
	}
});
