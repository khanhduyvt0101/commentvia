import { ArrowRight } from "lucide-react";
import type { WebsiteTranslation } from "../i18n";
import { signUpUrl } from "../site";

export function Cta({ t }: { t: WebsiteTranslation }) {
	return (
		<section className="cta-section" aria-labelledby="cta-title">
			<div>
				<h2 id="cta-title">{t.cta.title}</h2>
				<p>{t.cta.body}</p>
			</div>
			<a className="button primary-button" href={signUpUrl}>
				{t.nav.getStarted}
				<ArrowRight size={17} />
			</a>
		</section>
	);
}
