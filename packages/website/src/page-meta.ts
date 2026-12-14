import type { Language, WebsiteTranslation } from "./i18n";
import { legalDescriptions, legalTitles } from "./legal/titles";
import type { SitePage } from "./site";

const brandName = "CommentVia";

/** <title> and description of a page: one source for the prerendered head and the in-page language switch. */
export function pageMeta(
	language: Language,
	page: SitePage,
	t: WebsiteTranslation,
): { title: string; description: string } {
	if (page === "keyword-checker") {
		return {
			title: `${t.checkerPage.metaTitle} | ${brandName}`,
			description: t.checkerPage.metaDescription,
		};
	}
	if (page) {
		return {
			title: `${legalTitles[language][page]} | ${brandName}`,
			description: legalDescriptions[language][page],
		};
	}
	return { title: t.meta.title, description: t.meta.description };
}
