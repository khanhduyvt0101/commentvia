import { Monitor, Moon, Sun } from "lucide-react";
import type { CSSProperties } from "react";
import logoMarkUrl from "../assets/commentvia-mark.png";
import type { Language, WebsiteTranslation } from "../i18n";
import type { LegalDocuments } from "../legal/types";
import { getLanguagePath, type Theme, themeOrder } from "../site";

type FooterProps = {
	t: WebsiteTranslation;
	language: Language;
	legal: LegalDocuments;
	theme: Theme;
	onTheme: (theme: Theme) => void;
};

export function Footer({ t, language, legal, theme, onTheme }: FooterProps) {
	return (
		<footer className="site-footer">
			<div className="footer-brand">
				<img src={logoMarkUrl} alt="" />
				<div>
					<strong>CommentVia</strong>
					<p>{t.footer.tagline}</p>
				</div>
			</div>
			<nav className="footer-links" aria-label="Legal links">
				<a href={getLanguagePath(language, "privacy")}>{legal.privacy.title}</a>
				<a href={getLanguagePath(language, "terms")}>{legal.terms.title}</a>
				<a href={getLanguagePath(language, "data-deletion")}>
					{legal["data-deletion"].title}
				</a>
			</nav>
			<fieldset className="theme-switch">
				<legend className="sr-only">{t.footer.theme}</legend>
				<div
					className="theme-toggle"
					style={
						{
							"--theme-index": themeOrder.indexOf(theme),
						} as CSSProperties
					}
				>
					<span aria-hidden="true" className="theme-toggle-thumb" />
					<button
						type="button"
						aria-label={t.footer.system}
						aria-pressed={theme === "system"}
						onClick={() => onTheme("system")}
					>
						<Monitor size={15} />
						<span>{t.footer.system}</span>
					</button>
					<button
						type="button"
						aria-label={t.footer.light}
						aria-pressed={theme === "light"}
						onClick={() => onTheme("light")}
					>
						<Sun size={15} />
						<span>{t.footer.light}</span>
					</button>
					<button
						type="button"
						aria-label={t.footer.dark}
						aria-pressed={theme === "dark"}
						onClick={() => onTheme("dark")}
					>
						<Moon size={15} />
						<span>{t.footer.dark}</span>
					</button>
				</div>
			</fieldset>
		</footer>
	);
}
