import { ArrowRight, Menu, X } from "lucide-react";
import logoMarkUrl from "../assets/commentvia-mark.png";
import {
	type Language,
	languageFlags,
	languageLabels,
	supportedLanguages,
	type WebsiteTranslation,
} from "../i18n";
import type { LegalPage } from "../legal/types";
import { getLanguagePath, signInUrl, signUpUrl } from "../site";

type HeaderProps = {
	t: WebsiteTranslation;
	language: Language;
	legalPage: LegalPage | undefined;
	languagePath: string;
	onChangeLanguage: (language: Language) => void;
	onOpenMenu: () => void;
	menuOpen: boolean;
};

export function SiteHeader({
	t,
	language,
	legalPage,
	languagePath,
	onChangeLanguage,
	onOpenMenu,
	menuOpen,
}: HeaderProps) {
	return (
		<header className="site-header">
			<a className="brand" href={languagePath} aria-label="CommentVia home">
				<img src={logoMarkUrl} alt="" />
				<span>CommentVia</span>
			</a>
			<nav className="site-nav" aria-label="Main navigation">
				<a href={`${languagePath}#how`}>{t.nav.how}</a>
				<a href={`${languagePath}#use-cases`}>{t.nav.useCases}</a>
				<a href={`${languagePath}#pricing`}>{t.nav.pricing}</a>
				<a href={`${languagePath}#faq`}>{t.nav.faq}</a>
			</nav>
			<div className="header-actions">
				<details className="language-menu">
					<summary aria-label={t.nav.language}>
						<span aria-hidden="true" className="language-flag">
							{languageFlags[language]}
						</span>
					</summary>
					<div className="language-popover">
						{supportedLanguages.map((option) => (
							<a
								key={option}
								href={getLanguagePath(option, legalPage)}
								hrefLang={option}
								lang={option}
								aria-current={language === option ? "page" : undefined}
								onClick={(event) => {
									event.preventDefault();
									onChangeLanguage(option);
									event.currentTarget
										.closest("details")
										?.removeAttribute("open");
								}}
							>
								<span aria-hidden="true" className="language-flag">
									{languageFlags[option]}
								</span>
								<span>{languageLabels[option]}</span>
							</a>
						))}
					</div>
				</details>
				<a className="button secondary-button" href={signInUrl}>
					{t.nav.signIn}
				</a>
				<a className="button primary-button" href={signUpUrl}>
					{t.nav.getStarted}
					<ArrowRight size={17} />
				</a>
			</div>
			<button
				className="mobile-menu-button"
				type="button"
				aria-label={t.nav.menu}
				aria-expanded={menuOpen}
				aria-controls="mobile-menu-sheet"
				onClick={onOpenMenu}
			>
				<Menu size={20} />
			</button>
		</header>
	);
}

type MobileMenuProps = {
	t: WebsiteTranslation;
	language: Language;
	legalPage: LegalPage | undefined;
	onChangeLanguage: (language: Language) => void;
	onClose: () => void;
	onScrollTo: (id: string) => void;
};

export function MobileMenu({
	t,
	language,
	legalPage,
	onChangeLanguage,
	onClose,
	onScrollTo,
}: MobileMenuProps) {
	return (
		<div className="mobile-menu-layer">
			<button
				className="mobile-menu-backdrop"
				type="button"
				aria-label={t.nav.closeMenu}
				onClick={onClose}
			/>
			<aside
				className="mobile-menu-sheet"
				id="mobile-menu-sheet"
				aria-label={t.nav.menu}
			>
				<div className="mobile-sheet-header">
					<button
						className="brand"
						type="button"
						aria-label="CommentVia home"
						onClick={() => onScrollTo("top")}
					>
						<img src={logoMarkUrl} alt="" />
						<span>CommentVia</span>
					</button>
					<button
						className="mobile-menu-close"
						type="button"
						aria-label={t.nav.closeMenu}
						onClick={onClose}
					>
						<X size={20} />
					</button>
				</div>
				<nav className="mobile-sheet-nav" aria-label="Mobile navigation">
					<button type="button" onClick={() => onScrollTo("how")}>
						{t.nav.how}
					</button>
					<button type="button" onClick={() => onScrollTo("use-cases")}>
						{t.nav.useCases}
					</button>
					<button type="button" onClick={() => onScrollTo("pricing")}>
						{t.nav.pricing}
					</button>
					<button type="button" onClick={() => onScrollTo("faq")}>
						{t.nav.faq}
					</button>
				</nav>
				<nav className="mobile-sheet-languages" aria-label={t.nav.language}>
					{supportedLanguages.map((option) => (
						<a
							key={option}
							href={getLanguagePath(option, legalPage)}
							hrefLang={option}
							lang={option}
							aria-current={language === option ? "page" : undefined}
							onClick={(event) => {
								event.preventDefault();
								onChangeLanguage(option);
							}}
						>
							<span aria-hidden="true" className="language-flag">
								{languageFlags[option]}
							</span>
							<span>{languageLabels[option]}</span>
						</a>
					))}
				</nav>
				<div className="mobile-sheet-actions">
					<a
						className="button secondary-button"
						href={signInUrl}
						onClick={onClose}
					>
						{t.nav.signIn}
					</a>
					<a
						className="button primary-button"
						href={signUpUrl}
						onClick={onClose}
					>
						{t.nav.getStarted}
						<ArrowRight size={17} />
					</a>
				</div>
			</aside>
		</div>
	);
}
