import { useEffect, useState } from "react";
import { useHeadTags } from "./head";
import i18n, { type Language, resources } from "./i18n";
import { legalDocumentsByLanguage } from "./legal";
import { LegalDocumentPage } from "./legal/legal-page";
import { Cta } from "./sections/cta";
import { Faq } from "./sections/faq";
import { Footer } from "./sections/footer";
import { MobileMenu, SiteHeader } from "./sections/header";
import { Hero } from "./sections/hero";
import { How } from "./sections/how";
import { Pricing } from "./sections/pricing";
import { UseCases } from "./sections/use-cases";
import {
	getBrowserLanguage,
	getLanguagePath,
	getPathLanguage,
	getSavedTheme,
	languageFromCode,
	type SitePage,
	type Theme,
} from "./site";

export type AppProps = {
	/** Language of the prerendered HTML (the path's language; `en` for `/`). */
	initialLanguage: Language;
	/** Which page this is; the server and the browser must agree so hydration matches. */
	page: SitePage;
};

export function App({ initialLanguage, page: legalPage }: AppProps) {
	const [language, setLanguage] = useState<Language>(initialLanguage);
	// `null` until the saved theme is read after hydration (the prerendered HTML has no localStorage).
	const [theme, setTheme] = useState<Theme | null>(null);
	const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
	const legal = legalDocumentsByLanguage[language];
	const legalDocument = legalPage ? legal[legalPage] : undefined;
	const t = resources[language].translation;
	const languagePath = getLanguagePath(language);
	const pagePath = getLanguagePath(language, legalPage);

	useHeadTags({ language, heroTitle: t.hero.title, legalDocument, legalPage });

	const changeLanguage = (nextLanguage: Language) => {
		const nextPath = getLanguagePath(nextLanguage, legalPage);
		window.history.pushState(null, "", nextPath);
		void i18n.changeLanguage(nextLanguage);
		setMobileMenuOpen(false);
	};

	const scrollToSection = (id: string) => {
		setMobileMenuOpen(false);
		if (legalPage) {
			window.location.href = `${languagePath}#${id}`;
			return;
		}
		document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
		window.history.replaceState(null, "", `${languagePath}#${id}`);
	};

	useEffect(() => {
		const follow = (next: string) =>
			setLanguage(languageFromCode(next) ?? "en");
		i18n.on("languageChanged", follow);
		return () => i18n.off("languageChanged", follow);
	}, []);

	useEffect(() => {
		if (!getPathLanguage(window.location.pathname)) {
			// `/` is prerendered in English; a visitor without a language path gets their saved or browser language.
			const detected =
				languageFromCode(i18n.resolvedLanguage ?? "") ?? getBrowserLanguage();
			window.history.replaceState(
				null,
				"",
				`${getLanguagePath(detected, legalPage)}${window.location.search}${window.location.hash}`,
			);
			void i18n.changeLanguage(detected);
			setLanguage(detected);
		}
	}, [legalPage]);

	useEffect(() => {
		const syncLanguageFromPath = () => {
			void i18n.changeLanguage(
				getPathLanguage(window.location.pathname) ?? getBrowserLanguage(),
			);
		};

		window.addEventListener("popstate", syncLanguageFromPath);
		return () => window.removeEventListener("popstate", syncLanguageFromPath);
	}, [pagePath]);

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

	return (
		<div className="site-shell">
			<SiteHeader
				t={t}
				language={language}
				legalPage={legalPage}
				languagePath={languagePath}
				onChangeLanguage={changeLanguage}
				onOpenMenu={() => setMobileMenuOpen(true)}
				menuOpen={mobileMenuOpen}
			/>

			{mobileMenuOpen ? (
				<MobileMenu
					t={t}
					language={language}
					legalPage={legalPage}
					onChangeLanguage={changeLanguage}
					onClose={() => setMobileMenuOpen(false)}
					onScrollTo={scrollToSection}
				/>
			) : null}

			{legalDocument ? (
				<LegalDocumentPage document={legalDocument} />
			) : (
				<main id="top">
					<Hero t={t} />
					<How t={t} />
					<UseCases t={t} />
					<Pricing t={t} />
					<Faq t={t} />
					<Cta t={t} />
				</main>
			)}

			<Footer
				t={t}
				language={language}
				legal={legal}
				theme={theme ?? "system"}
				onTheme={setTheme}
			/>
		</div>
	);
}
