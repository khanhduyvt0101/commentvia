import { beforeAll, expect, test } from "bun:test";
import { readFile } from "node:fs/promises";
import { preparePage, renderPage } from "../src/entry-server";
import { content } from "../src/i18n";
import { legalDocuments } from "../src/legal";
import { legalTitles } from "../src/legal/titles";
import {
	type PageSlug,
	pages,
	renderHtml,
	supportedLanguages,
} from "../scripts/lib/seo-pages";

// Essential flow: every locale page ships its content in the HTML (SEO, no blank page before JS) and keeps the
// privacy / terms / data-deletion links that Meta and Google reviews point to. Same functions as the build
// (scripts/generate-seo.ts), rendered in-process.
type Language = (typeof supportedLanguages)[number];
const template = await readFile(
	new URL("../index.html", import.meta.url),
	"utf8",
);
const appPage = (page: PageSlug) => (page === "" ? undefined : page);
const html = (language: Language, page: PageSlug) =>
	renderHtml(template, language, page, renderPage(language, appPage(page)));
const text = (value: string) =>
	value
		.replace(/<[^>]+>/g, "")
		.replaceAll("&amp;", "&")
		.replaceAll("&#x27;", "'")
		.replaceAll("&quot;", '"');
const h1 = (page: string) => text(page.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? "");

beforeAll(async () => {
	for (const language of supportedLanguages) {
		for (const page of pages) await preparePage(language, appPage(page));
	}
});

for (const language of supportedLanguages) {
	test(`${language}: landing page is prerendered with its H1 and the legal links`, () => {
		const page = html(language, "");
		expect(h1(page)).toBe(content(language).hero.title);
		expect(page).toContain(
			`<html lang="${language}" dir="${language === "ar" ? "rtl" : "ltr"}">`,
		);
		for (const legal of ["privacy", "terms", "data-deletion"]) {
			expect(page).toContain(`href="/${language}/${legal}"`);
		}
	});

	test(`${language}: legal pages keep their text and title`, () => {
		for (const page of ["privacy", "terms", "data-deletion"] as const) {
			const out = html(language, page);
			const document = legalDocuments(language)?.[page];
			expect(h1(out)).toBe(document?.title ?? "missing");
			expect(legalTitles[language][page]).toBe(document?.title ?? "missing");
			expect(out).toContain(`href="/${language}/privacy"`);
		}
	});

	test(`${language}: keyword checker page is prerendered`, () => {
		const out = html(language, "keyword-checker");
		expect(h1(out)).toBe(content(language).checkerPage.title);
		expect(out).toContain(`href="/${language}/data-deletion"`);
	});
}
