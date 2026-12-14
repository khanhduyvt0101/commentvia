export type LegalPage = "privacy" | "terms" | "data-deletion";

export type LegalSection = {
	title: string;
	body?: string[];
	items?: string[];
};

export type LegalDocument = {
	title: string;
	description: string;
	lastUpdated: string;
	intro: string[];
	sections: LegalSection[];
};

export type LegalDocuments = Record<LegalPage, LegalDocument>;
