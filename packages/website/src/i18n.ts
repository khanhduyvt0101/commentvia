import en from "./locales/en/translation.json";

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
export type WebsiteTranslation = typeof en;

export const languageLabels: Record<Language, string> = {
	ar: "العربية",
	de: "Deutsch",
	en: "English",
	es: "Español",
	fr: "Français",
	hi: "हिन्दी",
	ja: "日本語",
	pt: "Português",
	vi: "Tiếng Việt",
	zh: "中文",
};

export const languageFlags: Record<Language, string> = {
	ar: "🇸🇦",
	de: "🇩🇪",
	en: "🇺🇸",
	es: "🇪🇸",
	fr: "🇫🇷",
	hi: "🇮🇳",
	ja: "🇯🇵",
	pt: "🇵🇹",
	vi: "🇻🇳",
	zh: "🇨🇳",
};

export const languageDirections: Record<Language, "ltr" | "rtl"> = {
	ar: "rtl",
	de: "ltr",
	en: "ltr",
	es: "ltr",
	fr: "ltr",
	hi: "ltr",
	ja: "ltr",
	pt: "ltr",
	vi: "ltr",
	zh: "ltr",
};

// Each locale's copy is its own chunk: a page loads only its language (the landing JS budget is 90 kB gzip).
// English is bundled (the type source and the fallback).
const loaders: Record<
	Exclude<Language, "en">,
	() => Promise<{ default: WebsiteTranslation }>
> = {
	ar: () => import("./locales/ar/translation.json"),
	de: () => import("./locales/de/translation.json"),
	es: () => import("./locales/es/translation.json"),
	fr: () => import("./locales/fr/translation.json"),
	hi: () => import("./locales/hi/translation.json"),
	ja: () => import("./locales/ja/translation.json"),
	pt: () => import("./locales/pt/translation.json"),
	vi: () => import("./locales/vi/translation.json"),
	zh: () => import("./locales/zh/translation.json"),
};

const loaded: Partial<Record<Language, WebsiteTranslation>> = { en };

/** Loads a language's copy once; render only after it resolved (`content` is synchronous). */
export async function loadLanguage(language: Language): Promise<void> {
	if (loaded[language] || language === "en") return;
	loaded[language] = (await loaders[language]()).default;
}

export function content(language: Language): WebsiteTranslation {
	return loaded[language] ?? en;
}

/** `{{name}}` placeholders, the i18next syntax the locale files use. */
export function fill(
	text: string,
	values: Record<string, string | number>,
): string {
	return text.replace(/\{\{(\w+)\}\}/g, (match, key: string) =>
		key in values ? String(values[key]) : match,
	);
}

// Language choice: the path wins, then the saved choice, then the browser (the order and storage key the site used
// with i18next's detector, which was replaced by these few lines to keep the landing JS small).
const storageKey = "commentvia-website-language";
const listeners = new Set<(language: Language) => void>();

const matchLanguage = (value: string | null | undefined): Language | undefined =>
	value ? supportedLanguages.find((language) => value.toLowerCase() === language || value.toLowerCase().startsWith(`${language}-`)) : undefined;

/** The saved choice, else the browser's language, else English (used where the path has no language). */
export function detectLanguage(): Language {
	let saved: string | null = null;
	try {
		saved = localStorage.getItem(storageKey);
	} catch {
		// Storage blocked.
	}
	return matchLanguage(saved) ?? matchLanguage(navigator.language) ?? "en";
}

/** Remembers the visitor's language and tells the page (call after `loadLanguage`). */
export function changeLanguage(language: Language): void {
	try {
		localStorage.setItem(storageKey, language);
	} catch {
		// Storage blocked: the path still carries the language.
	}
	for (const listener of listeners) listener(language);
}

export function onLanguageChange(listener: (language: Language) => void): () => void {
	listeners.add(listener);
	return () => listeners.delete(listener);
}
