import { loadChunk } from "./lib/chunks";
import type en from "./locales/en/translation.json";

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

// Each locale's copy is its own chunk, English too: a page loads only its language (landing JS budget 90 kB gzip).
// Every locale file has the same keys as English (`bun run i18n:status`), so there is no runtime fallback.
const loaders: Record<
	Language,
	() => Promise<{ default: WebsiteTranslation }>
> = {
	en: () => import("./locales/en/translation.json"),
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

const loaded: Partial<Record<Language, WebsiteTranslation>> = {};

/** Loads a language's copy once; render only after it resolved (`content` is synchronous). */
export async function loadLanguage(language: Language): Promise<void> {
	loaded[language] ??= (await loadChunk(loaders[language])).default;
}

/** The copy of a loaded language (`loadLanguage` first; the page and the switcher always do). */
export function content(language: Language): WebsiteTranslation {
	const copy = loaded[language] ?? loaded.en;
	if (!copy) throw new Error(`Website copy for "${language}" is not loaded`);
	return copy;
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

const matchLanguage = (
	value: string | null | undefined,
): Language | undefined =>
	value
		? supportedLanguages.find(
				(language) =>
					value.toLowerCase() === language ||
					value.toLowerCase().startsWith(`${language}-`),
			)
		: undefined;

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

export function onLanguageChange(
	listener: (language: Language) => void,
): () => void {
	listeners.add(listener);
	return () => listeners.delete(listener);
}
