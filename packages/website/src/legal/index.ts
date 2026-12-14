import type { Language } from "../i18n";
import { ar } from "./ar";
import { de } from "./de";
import { en } from "./en";
import { es } from "./es";
import { fr } from "./fr";
import { hi } from "./hi";
import { ja } from "./ja";
import { pt } from "./pt";
import type { LegalDocuments } from "./types";
import { vi } from "./vi";
import { zh } from "./zh";

export type { LegalDocument, LegalDocuments, LegalPage } from "./types";

// The privacy, terms and data-deletion pages are referenced by Meta and Google reviews: text and URLs never move.
export const legalDocumentsByLanguage: Record<Language, LegalDocuments> = {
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
