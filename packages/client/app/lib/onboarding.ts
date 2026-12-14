/**
 * Onboarding (design-spec §5.1): the starter templates behind step 1's chips, the steps, and when Home sends a new
 * user here. Pure: the template text comes from the locale files through the `t` the caller passes in.
 */

export const NICHES = [
	"outfits",
	"recipes",
	"digital",
	"affiliate",
	"other",
] as const;
export type Niche = (typeof NICHES)[number];

/** The four steps; `onboarding_step` sends these names. */
export const ONBOARDING_STEPS = [
	"template",
	"connect",
	"scan",
	"live",
] as const;
export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];

export const isNiche = (value: unknown): value is Niche =>
	typeof value === "string" && (NICHES as readonly string[]).includes(value);

/** "LINK, Outfit ,link" -> ["LINK", "Outfit"]: trimmed, case-insensitive duplicates dropped, at most 20. */
export const parseKeywordList = (text: string): string[] => {
	const seen = new Set<string>();
	const out: string[] = [];
	for (const raw of text.split(/[,،、，]/)) {
		const keyword = raw.trim().slice(0, 40);
		const folded = keyword.toLocaleLowerCase();
		if (!keyword || seen.has(folded)) continue;
		seen.add(folded);
		out.push(keyword);
	}
	return out.slice(0, 20);
};

export type StarterTemplate = {
	niche: Niche;
	name: string;
	keywords: string[];
	dmMessage: string;
	replyVariants: string[];
};

/**
 * The starter rule for a chip, in the app's language. `translate` resolves `onboarding.template.<niche>.*` keys;
 * an empty reply line is left out, and a template always keeps at least one keyword (`LINK`).
 */
export const starterTemplate = (
	niche: Niche,
	translate: (key: string) => string,
): StarterTemplate => {
	const base = `onboarding.template.${niche}`;
	const keywords = parseKeywordList(translate(`${base}.keywords`));
	return {
		niche,
		name: translate(`${base}.name`),
		keywords: keywords.length ? keywords : ["LINK"],
		dmMessage: translate(`${base}.dm`),
		replyVariants: [1, 2, 3]
			.map((n) => translate(`${base}.reply${n}`).trim())
			.filter(Boolean),
	};
};

/** Home sends a signed-in user to `/onboarding` while they have no rule and never skipped or finished it. */
export const shouldShowOnboarding = (
	ruleCount: number | undefined,
	dismissed: boolean,
): boolean => ruleCount === 0 && !dismissed;

/**
 * The step after `step`. The scan needs a connected account, so without one the flow goes from "connect" to "live"
 * (the rule is saved paused).
 */
export const nextStep = (
	step: OnboardingStep,
	connected: boolean,
): OnboardingStep => {
	if (step === "template") return "connect";
	if (step === "connect") return connected ? "scan" : "live";
	return "live";
};

/** Storage keys (browser only): the draft survives the Instagram redirect; `dismissed` stops Home's redirect. */
export const ONBOARDING_DRAFT_KEY = "commentvia-onboarding";
export const ONBOARDING_DISMISSED_KEY = "commentvia-onboarding-dismissed";
/** Set right before leaving for Instagram so `/connections?provider=meta` hands the user back to onboarding. */
export const ONBOARDING_RETURN_KEY = "commentvia-onboarding-return";

export type OnboardingDraft = { niche: Niche; link: string };

export const readDraft = (raw: string | null): OnboardingDraft | null => {
	if (!raw) return null;
	try {
		const value = JSON.parse(raw) as Partial<OnboardingDraft>;
		return isNiche(value.niche) && typeof value.link === "string"
			? { niche: value.niche, link: value.link }
			: null;
	} catch {
		return null;
	}
};
