import { commentViaUrls } from "@commentvia/api-client/urls";
import {
	getDefaultApiBaseUrl,
	getDefaultWebsiteBaseUrl,
	trimTrailingSlash,
} from "@commentvia/util/urls";
import { type Language, supportedLanguages } from "./i18n";
import type { LegalPage } from "./legal/types";

export const { signIn: signInUrl, signUp: signUpUrl } = commentViaUrls;
export const siteUrl = trimTrailingSlash(getDefaultWebsiteBaseUrl());
export const apiBaseUrl = trimTrailingSlash(getDefaultApiBaseUrl());
export const ogImageUrl = `${siteUrl}/og-image.png`;

export const openGraphLocales: Record<Language, string> = {
	ar: "ar_SA",
	de: "de_DE",
	en: "en_US",
	es: "es_ES",
	fr: "fr_FR",
	hi: "hi_IN",
	ja: "ja_JP",
	pt: "pt_PT",
	vi: "vi_VN",
	zh: "zh_CN",
};

export type Theme = "system" | "light" | "dark";
export const themeOrder: Theme[] = ["system", "light", "dark"];

/** A prerendered page besides the landing page. */
export type SubPage = LegalPage | "keyword-checker";
/** A prerendered page: the landing page (`undefined`), the Keyword Checker or one of the legal pages. */
export type SitePage = SubPage | undefined;

export function languageFromCode(value: string): Language | undefined {
	const language = value.toLowerCase();
	for (const option of supportedLanguages) {
		if (language === option || language.startsWith(`${option}-`)) {
			return option;
		}
	}
	return undefined;
}

export function getPathLanguage(pathname: string): Language | undefined {
	const segment = pathname.split("/").filter(Boolean)[0];
	return segment ? languageFromCode(segment) : undefined;
}

function pageFromCode(value: string | undefined): SubPage | undefined {
	return value === "privacy" ||
		value === "terms" ||
		value === "data-deletion" ||
		value === "keyword-checker"
		? value
		: undefined;
}

export function getPathPage(pathname: string): SitePage {
	const segments = pathname.split("/").filter(Boolean);
	const pageSegment = getPathLanguage(pathname) ? segments[1] : segments[0];
	return pageFromCode(pageSegment);
}

export const isLegalPage = (page: SitePage): page is LegalPage =>
	page === "privacy" || page === "terms" || page === "data-deletion";

export function getBrowserLanguage(): Language {
	if (typeof navigator === "undefined") {
		return "en";
	}
	return languageFromCode(navigator.language) ?? "en";
}

export function getSavedTheme(): Theme {
	if (typeof localStorage === "undefined") {
		return "system";
	}

	const savedTheme = localStorage.getItem("commentvia-theme");
	return savedTheme === "light" ||
		savedTheme === "dark" ||
		savedTheme === "system"
		? savedTheme
		: "system";
}

export function getLanguagePath(language: Language, page?: SubPage) {
	return page ? `/${language}/${page}` : `/${language}/`;
}

export function getLanguageUrl(language: Language, page?: SubPage) {
	return `${siteUrl}${getLanguagePath(language, page)}`;
}

/** Locale digits grouping with Latin digits (numbers stay LTR and readable in every locale). */
export function formatNumber(language: Language, value: number): string {
	return new Intl.NumberFormat(language, { numberingSystem: "latn" }).format(
		value,
	);
}
