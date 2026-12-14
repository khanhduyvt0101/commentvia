import { expect, test } from "bun:test";
import { readFile } from "node:fs/promises";
import { renderPage } from "../src/entry-server";
import { resources } from "../src/i18n";
import { legalDocumentsByLanguage } from "../src/legal";
import {
	type PageSlug,
	pages,
	renderHtml,
	supportedLanguages,
} from "../scripts/lib/seo-pages";

// Essential flow: every locale page ships its content in the HTML (SEO, no blank page before JS) and keeps the
// privacy / terms / data-deletion links that Meta and Google reviews point to. Same functions as the build
// (scripts/generate-seo.ts), rendered in-process.
const template = await readFile(
	new URL("../index.html", import.meta.url),
	"utf8",
);
const html = (language: (typeof supportedLanguages)[number], page: PageSlug) =>
	renderHtml(
		template,
		language,
		page,
		renderPage(language, page === "" ? undefined : page),
	);
const text = (value: string) =>
	value
		.replaceAll("&amp;", "&")
		.replaceAll("&#x27;", "'")
		.replaceAll("&quot;", '"');

for (const language of supportedLanguages) {
	test(`${language}: landing page is prerendered with its H1 and the legal links`, () => {
		const page = html(language, "");
		const h1 = page.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? "";
		expect(text(h1.replace(/<[^>]+>/g, ""))).toBe(
			resources[language].translation.hero.title,
		);
		expect(page).toContain(
			`<html lang="${language}" dir="${language === "ar" ? "rtl" : "ltr"}">`,
		);
		for (const legal of ["privacy", "terms", "data-deletion"]) {
			expect(page).toContain(`href="/${language}/${legal}"`);
		}
	});

	test(`${language}: legal pages are prerendered with their title`, () => {
		for (const page of pages.filter((slug) => slug !== "")) {
			const out = html(language, page);
			const h1 = out.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? "";
			expect(text(h1)).toBe(legalDocumentsByLanguage[language][page].title);
		}
	});
}
