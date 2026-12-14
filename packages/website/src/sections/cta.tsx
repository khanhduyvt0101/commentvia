import type { Language, WebsiteTranslation } from "../i18n";
import { fill } from "../i18n";
import { formatNumber, signUpUrl } from "../site";
import "./cta.css";

/** Final CTA: the tally's end frame shrunk to a strip (spec §3.8). */
export function Cta({
	t,
	language,
}: {
	t: WebsiteTranslation;
	language: Language;
}) {
	const total = formatNumber(language, 1240);
	return (
		<section className="section cta" aria-labelledby="cta-title">
			<div className="cta-card">
				<div className="cta-strip">
					<span className="example-label">{t.common.example}</span>
					<span className="num">{fill(t.hero.summary, { count: total })}</span>
				</div>
				<h2 className="section-title" id="cta-title">
					{t.cta.title}
				</h2>
				<p className="section-body">{t.cta.body}</p>
				<a className="button primary-button" href={signUpUrl}>
					{t.nav.getStarted}
				</a>
			</div>
		</section>
	);
}
