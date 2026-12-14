import { Monitor, Moon, Sun } from "lucide-react";
import logoMarkUrl from "../assets/commentvia-mark.png";
import type { Language, WebsiteTranslation } from "../i18n";
import { legalTitles } from "../legal/titles";
import { getLanguagePath, type Theme, themeOrder } from "../site";
import "./footer.css";

const ThemeIcon = { system: Monitor, light: Sun, dark: Moon };

type FooterProps = {
	t: WebsiteTranslation;
	language: Language;
	theme: Theme;
	onTheme: (theme: Theme) => void;
};

export function Footer({ t, language, theme, onTheme }: FooterProps) {
	const home = getLanguagePath(language);
	const legal = legalTitles[language];
	return (
		<footer className="site-footer">
			<div className="footer-inner">
				<div className="footer-brand">
					<img src={logoMarkUrl} alt="" width={30} height={30} />
					<div>
						<strong>CommentVia</strong>
						<p>{t.footer.tagline}</p>
					</div>
				</div>
				<nav className="footer-links" aria-label={t.footer.product}>
					<a href={`${home}#how`}>{t.nav.how}</a>
					<a href={`${getLanguagePath(language, "keyword-checker")}/`}>
						{t.nav.checker}
					</a>
					<a href={`${home}#pricing`}>{t.nav.pricing}</a>
					<a href={`${home}#faq`}>{t.nav.faq}</a>
				</nav>
				<nav className="footer-links" aria-label={t.footer.legal}>
					<a href={getLanguagePath(language, "privacy")}>{legal.privacy}</a>
					<a href={getLanguagePath(language, "terms")}>{legal.terms}</a>
					<a href={getLanguagePath(language, "data-deletion")}>
						{legal["data-deletion"]}
					</a>
				</nav>
				<fieldset className="theme-switch">
					<legend className="sr-only">{t.footer.theme}</legend>
					{themeOrder.map((option) => {
						const Icon = ThemeIcon[option];
						return (
							<button
								key={option}
								type="button"
								aria-pressed={theme === option}
								onClick={() => onTheme(option)}
							>
								<Icon size={15} aria-hidden="true" />
								<span>{t.footer[option]}</span>
							</button>
						);
					})}
				</fieldset>
			</div>
		</footer>
	);
}
