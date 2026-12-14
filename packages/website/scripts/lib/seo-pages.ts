import { plans } from "@commentvia/util/plans";
import {
	getDefaultWebsiteBaseUrl,
	trimTrailingSlash,
} from "@commentvia/util/urls";
import { pageMeta } from "../../src/page-meta";
import type { SubPage } from "../../src/site";
import ar from "../../src/locales/ar/translation.json";
import de from "../../src/locales/de/translation.json";
import en from "../../src/locales/en/translation.json";
import es from "../../src/locales/es/translation.json";
import fr from "../../src/locales/fr/translation.json";
import hi from "../../src/locales/hi/translation.json";
import ja from "../../src/locales/ja/translation.json";
import pt from "../../src/locales/pt/translation.json";
import vi from "../../src/locales/vi/translation.json";
import zh from "../../src/locales/zh/translation.json";

export const siteUrl = trimTrailingSlash(getDefaultWebsiteBaseUrl());
const siteRootUrl = `${siteUrl}/`;
const brandName = "CommentVia";
const ogImageUrl = `${siteUrl}/og-image.png`;
const supportEmail = "khanhduyvt0101@gmail.com";

export const supportedLanguages = [
	"en",
	"vi",
	"es",
	"zh",
	"hi",
	"ar",
	"pt",
	"fr",
	"de",
	"ja",
] as const;

export type Language = (typeof supportedLanguages)[number];
type Translation = typeof en;
export type PageSlug = "" | SubPage;

const resources: Record<Language, Translation> = {
	en,
	vi,
	es,
	zh,
	hi,
	ar,
	pt,
	fr,
	de,
	ja,
};

const localeMap: Record<Language, string> = {
	en: "en_US",
	vi: "vi_VN",
	es: "es_ES",
	zh: "zh_CN",
	hi: "hi_IN",
	ar: "ar_SA",
	pt: "pt_PT",
	fr: "fr_FR",
	de: "de_DE",
	ja: "ja_JP",
};

export const pages: PageSlug[] = [
	"",
	"keyword-checker",
	"privacy",
	"terms",
	"data-deletion",
];

function escapeHtml(value: string) {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;");
}

function absoluteUrl(language: Language, page: PageSlug) {
	return `${siteUrl}/${language}/${page ? `${page}/` : ""}`;
}

export function getTitle(language: Language, page: PageSlug) {
	return pageMeta(language, page || undefined, resources[language]).title;
}

function getDescription(language: Language, page: PageSlug) {
	return pageMeta(language, page || undefined, resources[language]).description;
}

function alternates(page: PageSlug) {
	const links = supportedLanguages.map(
		(language) =>
			`<link rel="alternate" hreflang="${language}" href="${absoluteUrl(
				language,
				page,
			)}" />`,
	);
	links.push(
		`<link rel="alternate" hreflang="x-default" href="${
			page ? absoluteUrl("en", page) : siteRootUrl
		}" />`,
	);
	return links.join("\n\t\t");
}

// The public plans (Free, Pro monthly, Pro yearly) from @commentvia/util; the founding offer is limited, not listed.
function offers() {
	return plans
		.filter((plan) => !plan.founding)
		.map((plan) => ({
			"@type": "Offer",
			name: plan.interval ? `${plan.name} (${plan.interval}ly)` : plan.name,
			price: (plan.priceCents / 100).toFixed(0),
			priceCurrency: "USD",
		}));
}

function jsonLd(language: Language, page: PageSlug) {
	if (page) {
		return {
			"@context": "https://schema.org",
			"@type": "WebPage",
			name: getTitle(language, page),
			description: getDescription(language, page),
			url: absoluteUrl(language, page),
			inLanguage: language,
			isPartOf: {
				"@type": "WebSite",
				name: brandName,
				url: siteRootUrl,
			},
		};
	}

	return {
		"@context": "https://schema.org",
		"@graph": [
			{
				"@type": "WebSite",
				name: brandName,
				url: siteRootUrl,
				inLanguage: language,
				publisher: {
					"@id": `${siteUrl}/#organization`,
				},
			},
			{
				"@id": `${siteUrl}/#organization`,
				"@type": "Organization",
				name: brandName,
				url: siteUrl,
				logo: `${siteUrl}/favicon.png`,
				email: supportEmail,
			},
			{
				"@type": "SoftwareApplication",
				name: brandName,
				applicationCategory: "BusinessApplication",
				operatingSystem: "Web",
				description: getDescription(language, page),
				url: absoluteUrl(language, page),
				image: ogImageUrl,
				offers: offers(),
			},
		],
	};
}

// Before first paint (the body is prerendered): the saved/system dark theme, and `motion` when the visitor allows
// animation (the hero then starts from its first frame instead of flashing the end frame).
const themeScript =
	'try{var d=document.documentElement,t=localStorage.getItem("commentvia-theme");if(t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches))d.classList.add("dark");if(!matchMedia("(prefers-reduced-motion: reduce)").matches)d.classList.add("motion")}catch(e){}';

function headHtml(language: Language, page: PageSlug, fontHref?: string) {
	const title = getTitle(language, page);
	const description = getDescription(language, page);
	const canonical = absoluteUrl(language, page);
	const ogLocaleAlternates = supportedLanguages
		.filter((option) => option !== language)
		.map(
			(option) =>
				`<meta property="og:locale:alternate" content="${localeMap[option]}" />`,
		)
		.join("\n\t\t");

	return `<meta charset="UTF-8" />
		<meta name="viewport" content="width=device-width, initial-scale=1.0" />
		<meta http-equiv="content-language" content="${language}" />
		<meta name="theme-color" content="#FAF7F2" />
		<meta name="color-scheme" content="light dark" />
		<link rel="icon" type="image/png" href="/favicon.png" />
		<link rel="apple-touch-icon" href="/favicon.png" />
		<link rel="canonical" href="${canonical}" />
		${alternates(page)}
		<meta name="description" content="${escapeHtml(description)}" />
		<meta name="robots" content="index, follow, max-image-preview:large" />
		<meta property="og:type" content="website" />
		<meta property="og:site_name" content="${brandName}" />
		<meta property="og:locale" content="${localeMap[language]}" />
		${ogLocaleAlternates}
		<meta property="og:title" content="${escapeHtml(title)}" />
		<meta property="og:description" content="${escapeHtml(description)}" />
		<meta property="og:image" content="${ogImageUrl}" />
		<meta property="og:image:width" content="1200" />
		<meta property="og:image:height" content="630" />
		<meta property="og:url" content="${canonical}" />
		<meta name="twitter:card" content="summary_large_image" />
		<meta name="twitter:title" content="${escapeHtml(title)}" />
		<meta name="twitter:description" content="${escapeHtml(description)}" />
		<meta name="twitter:image" content="${ogImageUrl}" />
		<script type="application/ld+json">${JSON.stringify(jsonLd(language, page))}</script>
		<script>${themeScript}</script>${
			fontHref
				? `\n\t\t<link rel="preload" href="${fontHref}" as="font" type="font/woff2" crossorigin />`
				: ""
		}
		<title>${escapeHtml(title)}</title>`;
}

function preservedHeadAssets(template: string) {
	const head = template.match(/<head>([\s\S]*?)<\/head>/)?.[1] ?? "";
	return head
		.split("\n")
		.map((line) => line.trim())
		.filter(
			(line) =>
				line.startsWith('<link rel="modulepreload"') ||
				line.startsWith('<link rel="stylesheet"') ||
				line.startsWith('<script type="module"') ||
				// The support chat launcher at first paint (vite.config.ts `supportChatEarly`), after the stylesheets.
				line.startsWith('<script src="/support-chat-early.js"'),
		)
		.join("\n\t\t");
}

/** One page's HTML: the SEO head for (language, page) and the prerendered app markup inside #root. */
export function renderHtml(
	template: string,
	language: Language,
	page: PageSlug,
	appHtml: string,
	fontHref?: string,
) {
	const assets = preservedHeadAssets(template);
	const head = [headHtml(language, page, fontHref), assets]
		.filter(Boolean)
		.join("\n\t\t");

	return template
		.replace(
			/<html[^>]*>/,
			`<html lang="${language}" dir="${language === "ar" ? "rtl" : "ltr"}">`,
		)
		.replace(/<head>[\s\S]*?<\/head>/, `<head>\n\t\t${head}\n\t</head>`)
		.replace(/<div id="root"><\/div>/, () => `<div id="root">${appHtml}</div>`);
}

export function sitemapXml() {
	const urlEntries = pages.flatMap((page) =>
		supportedLanguages.map((language) => {
			const links = [
				...supportedLanguages.map(
					(option) =>
						`		<xhtml:link rel="alternate" hreflang="${option}" href="${absoluteUrl(
							option,
							page,
						)}" />`,
				),
				`		<xhtml:link rel="alternate" hreflang="x-default" href="${
					page ? absoluteUrl("en", page) : siteRootUrl
				}" />`,
			].join("\n");

			return `	<url>
		<loc>${absoluteUrl(language, page)}</loc>
${links}
		<changefreq>${page ? "monthly" : "weekly"}</changefreq>
		<priority>${page ? "0.7" : "1.0"}</priority>
	</url>`;
		}),
	);

	return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urlEntries.join("\n")}
</urlset>
`;
}
