import { type Language, loadLanguage } from "./i18n";
import { loadLegal } from "./legal";
import { loadCheckerPage } from "./pages";
import { isLegalPage, type SitePage } from "./site";

/** Loads what a page renders (its language's copy, legal text, the checker) before it renders or hydrates. */
export async function preparePage(
	language: Language,
	page: SitePage,
): Promise<void> {
	await Promise.all([
		loadLanguage(language),
		isLegalPage(page) ? loadLegal(language) : undefined,
		page === "keyword-checker" ? loadCheckerPage() : undefined,
	]);
}
