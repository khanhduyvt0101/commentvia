import { useEffect, useState } from "react";
import { useHeadTags } from "./head";
import {
	changeLanguage as rememberLanguage,
	content,
	detectLanguage,
	type Language,
	loadLanguage,
	onLanguageChange,
} from "./i18n";
import { legalDocuments, loadLegal } from "./legal";
import { LegalDocumentPage } from "./legal/legal-page";
import { checkerPage } from "./pages";
import { Cta } from "./sections/cta";
import { Faq } from "./sections/faq";
import { Footer } from "./sections/footer";
import { MobileMenu, SiteHeader } from "./sections/header";
import { HeroTally } from "./sections/hero-tally";
import { KeywordChecker } from "./sections/keyword-checker";
import { Pricing } from "./sections/pricing";
import { Rewind } from "./sections/rewind";
import { SafeDefaults } from "./sections/safe-defaults";
import { TrailExplainer } from "./sections/trail-explainer";
import {
	getLanguagePath,
	getPathLanguage,
	getSavedTheme,
	isLegalPage,
	type SitePage,
	type Theme,
} from "./site";
import { handleChunkError } from "./telemetry";

export type AppProps = {
	/** Language of the prerendered HTML (the path's language; `en` for `/`). */
	initialLanguage: Language;
	/** Which page this is; the server and the browser must agree so hydration matches. */
	page: SitePage;
};

/** Loads a language's copy (and legal text on a legal page) before switching to it. */
async function switchTo(language: Language, page: SitePage) {
	await loadLanguage(language);
	if (isLegalPage(page)) await loadLegal(language);
}

const onChunkError = (error: unknown) =>
	handleChunkError(error, "language-switch");

export function App({ initialLanguage, page }: AppProps) {
	const [language, setLanguage] = useState<Language>(initialLanguage);
	// `null` until the saved theme is read after hydration (the prerendered HTML has no localStorage).
	const [theme, setTheme] = useState<Theme | null>(null);
	const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
	const t = content(language);
	const legalDocument = isLegalPage(page)
		? legalDocuments(language)?.[page]
		: undefined;
	const CheckerPage = page === "keyword-checker" ? checkerPage() : undefined;
	const languagePath = getLanguagePath(language);

	useHeadTags({ language, page, t });

	const changeLanguage = (next: Language) => {
		setMobileMenuOpen(false);
		const path = `${getLanguagePath(next, page)}${page ? "/" : ""}`;
		switchTo(next, page).then(
			() => {
				window.history.pushState(null, "", path);
				rememberLanguage(next);
			},
			// The copy did not arrive: open that language's own prerendered page instead.
			() => window.location.assign(path),
		);
	};

	const scrollToSection = (id: string) => {
		setMobileMenuOpen(false);
		if (page) {
			window.location.href = `${languagePath}#${id}`;
			return;
		}
		document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
		window.history.replaceState(null, "", `${languagePath}#${id}`);
	};

	useEffect(() => onLanguageChange(setLanguage), []);

	useEffect(() => {
		const pathLanguage = getPathLanguage(window.location.pathname);
		if (pathLanguage) {
			rememberLanguage(pathLanguage);
			return;
		}
		// `/` is prerendered in English; a visitor without a language path gets their saved or browser language.
		const detected = detectLanguage();
		switchTo(detected, page).then(() => {
			window.history.replaceState(
				null,
				"",
				`${getLanguagePath(detected, page)}${window.location.search}${window.location.hash}`,
			);
			rememberLanguage(detected);
		}, onChunkError);
	}, [page]);

	useEffect(() => {
		const syncLanguageFromPath = () => {
			const next =
				getPathLanguage(window.location.pathname) ?? detectLanguage();
			switchTo(next, page).then(() => rememberLanguage(next), onChunkError);
		};
		window.addEventListener("popstate", syncLanguageFromPath);
		return () => window.removeEventListener("popstate", syncLanguageFromPath);
	}, [page]);

	useEffect(() => {
		setTheme(getSavedTheme());
	}, []);

	useEffect(() => {
		if (!theme) return;
		const root = document.documentElement;
		const applyTheme = () => {
			const prefersDark = window.matchMedia(
				"(prefers-color-scheme: dark)",
			).matches;
			const resolvedTheme =
				theme === "system" ? (prefersDark ? "dark" : "light") : theme;
			root.classList.toggle("dark", resolvedTheme === "dark");
			root.dataset.theme = theme;
		};

		applyTheme();
		localStorage.setItem("commentvia-theme", theme);

		const media = window.matchMedia("(prefers-color-scheme: dark)");
		media.addEventListener("change", applyTheme);
		return () => media.removeEventListener("change", applyTheme);
	}, [theme]);

	useEffect(() => {
		document.body.style.overflow = mobileMenuOpen ? "hidden" : "";

		const closeOnEscape = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				setMobileMenuOpen(false);
			}
		};

		window.addEventListener("keydown", closeOnEscape);
		return () => {
			document.body.style.overflow = "";
			window.removeEventListener("keydown", closeOnEscape);
		};
	}, [mobileMenuOpen]);

	const nav = { t, language, page, onChangeLanguage: changeLanguage };
	return (
		<div className="site-shell">
			<SiteHeader
				{...nav}
				theme={theme ?? "system"}
				onTheme={setTheme}
				onOpenMenu={() => setMobileMenuOpen(true)}
				menuOpen={mobileMenuOpen}
			/>

			{mobileMenuOpen ? (
				<MobileMenu
					{...nav}
					onClose={() => setMobileMenuOpen(false)}
					onScrollTo={scrollToSection}
				/>
			) : null}

			{legalDocument ? (
				<LegalDocumentPage document={legalDocument} />
			) : CheckerPage ? (
				<CheckerPage t={t} />
			) : (
				<main id="top">
					<HeroTally t={t} language={language} />
					<TrailExplainer t={t} />
					<SafeDefaults t={t} />
					<KeywordChecker t={t} language={language} />
					<Rewind t={t} language={language} />
					<Pricing t={t} language={language} />
					<Faq t={t} />
					<Cta t={t} language={language} />
				</main>
			)}

			<Footer
				t={t}
				language={language}
				theme={theme ?? "system"}
				onTheme={setTheme}
			/>
		</div>
	);
}
