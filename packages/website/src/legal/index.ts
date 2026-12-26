import type { Language } from "../i18n";
import { loadChunk } from "../lib/chunks";
import type { LegalDocuments } from "./types";

export { legalTitles } from "./titles";
export type { LegalDocument, LegalDocuments, LegalPage } from "./types";

// The privacy, terms and data-deletion pages are referenced by Meta and Google reviews: text and URLs never move.
// Each language is its own chunk, loaded only on a legal page.
const loaders: Record<Language, () => Promise<LegalDocuments>> = {
	en: () => import("./en").then((m) => m.en),
	vi: () => import("./vi").then((m) => m.vi),
	es: () => import("./es").then((m) => m.es),
	zh: () => import("./zh").then((m) => m.zh),
	hi: () => import("./hi").then((m) => m.hi),
	ar: () => import("./ar").then((m) => m.ar),
	pt: () => import("./pt").then((m) => m.pt),
	fr: () => import("./fr").then((m) => m.fr),
	de: () => import("./de").then((m) => m.de),
	ja: () => import("./ja").then((m) => m.ja),
};

const loaded: Partial<Record<Language, LegalDocuments>> = {};

export async function loadLegal(language: Language): Promise<void> {
	loaded[language] ??= await loadChunk(loaders[language]);
}

/** The documents of a loaded language (`loadLegal` first), or undefined. */
export function legalDocuments(language: Language): LegalDocuments | undefined {
	return loaded[language];
}
