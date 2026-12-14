import { commentViaUrls } from "@commentvia/api-client/urls";
import { getDefaultWebsiteBaseUrl, trimTrailingSlash } from "@commentvia/util";
import { type Language, supportedLanguages } from "./i18n";
import type { LegalPage } from "./legal/types";

export const { signIn: signInUrl, signUp: signUpUrl } = commentViaUrls;
export const siteUrl = trimTrailingSlash(getDefaultWebsiteBaseUrl());
export const ogImageUrl = `${siteUrl}/og-image.png`;
export const defaultDescription =
	"CommentVia sends Instagram product links by DM when viewers comment a keyword on a post or Reel.";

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

/** A prerendered page: the landing page (`undefined`) or one of the legal pages. */
export type SitePage = LegalPage | undefined;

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

function legalPageFromCode(value: string | undefined): LegalPage | undefined {
	return value === "privacy" || value === "terms" || value === "data-deletion"
		? value
		: undefined;
}

export function getPathLegalPage(pathname: string): LegalPage | undefined {
	const segments = pathname.split("/").filter(Boolean);
	const pageSegment = getPathLanguage(pathname) ? segments[1] : segments[0];
	return legalPageFromCode(pageSegment);
}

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

export function getLanguagePath(language: Language, page?: LegalPage) {
	return page ? `/${language}/${page}` : `/${language}/`;
}

export function getLanguageUrl(language: Language, page?: LegalPage) {
	return `${siteUrl}${getLanguagePath(language, page)}`;
}
