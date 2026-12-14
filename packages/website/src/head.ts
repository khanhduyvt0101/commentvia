import { useEffect } from "react";
import { type Language, languageDirections, supportedLanguages } from "./i18n";
import type { LegalDocument, LegalPage } from "./legal/types";
import {
	defaultDescription,
	getLanguageUrl,
	ogImageUrl,
	openGraphLocales,
	siteUrl,
} from "./site";

function setHeadLink(
	selector: string,
	attributes: Record<string, string>,
): HTMLLinkElement {
	let link = document.head.querySelector<HTMLLinkElement>(selector);
	if (!link) {
		link = document.createElement("link");
		document.head.appendChild(link);
	}
	for (const [key, value] of Object.entries(attributes)) {
		link.setAttribute(key, value);
	}
	return link;
}

function setMetaTag(
	selector: string,
	attributes: Record<string, string>,
): HTMLMetaElement {
	let meta = document.head.querySelector<HTMLMetaElement>(selector);
	if (!meta) {
		meta = document.createElement("meta");
		document.head.appendChild(meta);
	}
	for (const [key, value] of Object.entries(attributes)) {
		meta.setAttribute(key, value);
	}
	return meta;
}

/** Keeps <html lang/dir> and the SEO head in step when the visitor switches language without a reload. */
export function useHeadTags({
	language,
	heroTitle,
	legalDocument,
	legalPage,
}: {
	language: Language;
	heroTitle: string;
	legalDocument: LegalDocument | undefined;
	legalPage: LegalPage | undefined;
}) {
	const pageUrl = getLanguageUrl(language, legalPage);
	useEffect(() => {
		document.documentElement.lang = language;
		document.documentElement.dir = languageDirections[language];
		const title = legalDocument
			? `${legalDocument.title} | CommentVia`
			: language === "en"
				? "CommentVia - Instagram comment to DM automation"
				: `${heroTitle} | CommentVia`;
		const description = legalDocument?.description ?? defaultDescription;

		document.title = title;
		setMetaTag('meta[http-equiv="content-language"]', {
			content: language,
			"http-equiv": "content-language",
		});
		setMetaTag('meta[name="description"]', {
			content: description,
			name: "description",
		});
		setMetaTag('meta[name="robots"]', {
			content: "index, follow, max-image-preview:large",
			name: "robots",
		});
		setMetaTag('meta[property="og:title"]', {
			content: title,
			property: "og:title",
		});
		setMetaTag('meta[property="og:description"]', {
			content: description,
			property: "og:description",
		});
		setMetaTag('meta[property="og:url"]', {
			content: pageUrl,
			property: "og:url",
		});
		setMetaTag('meta[property="og:image"]', {
			content: ogImageUrl,
			property: "og:image",
		});
		setMetaTag('meta[property="og:image:width"]', {
			content: "1200",
			property: "og:image:width",
		});
		setMetaTag('meta[property="og:image:height"]', {
			content: "630",
			property: "og:image:height",
		});
		setMetaTag('meta[property="og:locale"]', {
			content: openGraphLocales[language],
			property: "og:locale",
		});
		setMetaTag('meta[name="twitter:title"]', {
			content: title,
			name: "twitter:title",
		});
		setMetaTag('meta[name="twitter:description"]', {
			content: description,
			name: "twitter:description",
		});
		setMetaTag('meta[name="twitter:image"]', {
			content: ogImageUrl,
			name: "twitter:image",
		});

		setHeadLink('link[rel="canonical"]', {
			rel: "canonical",
			href: pageUrl,
		});

		for (const option of supportedLanguages) {
			setHeadLink(`link[rel="alternate"][hreflang="${option}"]`, {
				rel: "alternate",
				hreflang: option,
				href: getLanguageUrl(option, legalPage),
			});
		}

		setHeadLink('link[rel="alternate"][hreflang="x-default"]', {
			rel: "alternate",
			hreflang: "x-default",
			href: legalPage ? getLanguageUrl("en", legalPage) : `${siteUrl}/`,
		});
	}, [language, heroTitle, legalDocument, legalPage, pageUrl]);
}
