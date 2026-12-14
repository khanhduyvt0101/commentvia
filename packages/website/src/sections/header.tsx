import { Menu, Monitor, Moon, Sun, X } from "lucide-react";
import logoMarkUrl from "../assets/commentvia-mark.png";
import {
	type Language,
	languageFlags,
	languageLabels,
	supportedLanguages,
	type WebsiteTranslation,
} from "../i18n";
import {
	getLanguagePath,
	type SitePage,
	signInUrl,
	signUpUrl,
	type Theme,
	themeOrder,
} from "../site";
import "./header.css";

const ThemeIcon = { system: Monitor, light: Sun, dark: Moon };

type NavProps = {
	t: WebsiteTranslation;
	language: Language;
	page: SitePage;
	onChangeLanguage: (language: Language) => void;
};

/** Links to a landing section (from any page) and to the Keyword Checker. */
function navLinks(t: WebsiteTranslation, language: Language) {
	const home = getLanguagePath(language);
	return [
		{ href: `${home}#how`, label: t.nav.how, id: "how" },
		{
			href: `${getLanguagePath(language, "keyword-checker")}/`,
			label: t.nav.checker,
			id: "",
		},
		{ href: `${home}#pricing`, label: t.nav.pricing, id: "pricing" },
		{ href: `${home}#faq`, label: t.nav.faq, id: "faq" },
	];
}

function LanguageLinks({
	language,
	page,
	onChangeLanguage,
	onPick,
}: NavProps & { onPick?: () => void }) {
	return supportedLanguages.map((option) => (
		<a
			key={option}
			href={getLanguagePath(option, page)}
			hrefLang={option}
			lang={option}
			aria-current={language === option ? "page" : undefined}
			onClick={(event) => {
				event.preventDefault();
				event.currentTarget.closest("details")?.removeAttribute("open");
				onChangeLanguage(option);
				onPick?.();
			}}
		>
			<span aria-hidden="true" className="language-flag">
				{languageFlags[option]}
			</span>
			<span>{languageLabels[option]}</span>
		</a>
	));
}

type HeaderProps = NavProps & {
	theme: Theme;
	onTheme: (theme: Theme) => void;
	onOpenMenu: () => void;
	menuOpen: boolean;
};

export function SiteHeader(props: HeaderProps) {
	const { t, language, theme, onTheme, onOpenMenu, menuOpen } = props;
	const Icon = ThemeIcon[theme];
	const next =
		themeOrder[(themeOrder.indexOf(theme) + 1) % themeOrder.length] ??
		"system";
	return (
		<header className="site-header">
			<div className="header-inner">
				<a
					className="brand"
					href={getLanguagePath(language)}
					aria-label={t.nav.home}
				>
					<img src={logoMarkUrl} alt="" width={30} height={30} />
					<span>CommentVia</span>
				</a>
				<nav className="site-nav" aria-label={t.nav.main}>
					{navLinks(t, language).map((link) => (
						<a key={link.href} href={link.href}>
							{link.label}
						</a>
					))}
				</nav>
				<div className="header-actions">
					<details className="language-menu">
						<summary aria-label={t.nav.language}>
							<span aria-hidden="true" className="language-flag">
								{languageFlags[language]}
							</span>
						</summary>
						<div className="language-popover">
							<LanguageLinks {...props} />
						</div>
					</details>
					<button
						className="icon-button"
						type="button"
						aria-label={`${t.nav.theme}: ${t.footer[theme]}`}
						onClick={() => onTheme(next)}
					>
						<Icon size={18} aria-hidden="true" />
					</button>
					<a className="button ghost-button sign-in" href={signInUrl}>
						{t.nav.signIn}
					</a>
					<a className="button primary-button" href={signUpUrl}>
						{t.nav.getStarted}
					</a>
				</div>
				<button
					className="icon-button mobile-menu-button"
					type="button"
					aria-label={t.nav.menu}
					aria-expanded={menuOpen}
					aria-controls="mobile-menu-sheet"
					onClick={onOpenMenu}
				>
					<Menu size={20} aria-hidden="true" />
				</button>
			</div>
		</header>
	);
}

type MobileMenuProps = NavProps & {
	onClose: () => void;
	onScrollTo: (id: string) => void;
};

export function MobileMenu(props: MobileMenuProps) {
	const { t, language, onClose, onScrollTo } = props;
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
					<a
						className="brand"
						href={getLanguagePath(language)}
						aria-label={t.nav.home}
					>
						<img src={logoMarkUrl} alt="" width={30} height={30} />
						<span>CommentVia</span>
					</a>
					<button
						className="icon-button"
						type="button"
						aria-label={t.nav.closeMenu}
						onClick={onClose}
					>
						<X size={20} aria-hidden="true" />
					</button>
				</div>
				<nav className="mobile-sheet-nav" aria-label={t.nav.main}>
					{navLinks(t, language).map((link) => (
						<a
							key={link.href}
							href={link.href}
							onClick={(event) => {
								if (!link.id) return;
								event.preventDefault();
								onScrollTo(link.id);
							}}
						>
							{link.label}
						</a>
					))}
				</nav>
				<nav className="mobile-sheet-languages" aria-label={t.nav.language}>
					<LanguageLinks {...props} onPick={onClose} />
				</nav>
				<div className="mobile-sheet-actions">
					<a className="button ghost-button" href={signInUrl} onClick={onClose}>
						{t.nav.signIn}
					</a>
					<a
						className="button primary-button"
						href={signUpUrl}
						onClick={onClose}
					>
						{t.nav.getStarted}
					</a>
				</div>
			</aside>
		</div>
	);
}
