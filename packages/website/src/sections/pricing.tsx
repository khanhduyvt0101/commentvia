import { ArrowRight, Check } from "lucide-react";
import type { WebsiteTranslation } from "../i18n";
import { signUpUrl } from "../site";

export function Pricing({ t }: { t: WebsiteTranslation }) {
	return (
		<section className="pricing-section" id="pricing">
			<div className="section-heading">
				<h2>{t.pricing.title}</h2>
				<p>{t.pricing.body}</p>
			</div>
			<article className="pricing-card">
				<div>
					<h3>{t.pricing.plan}</h3>
					<p>
						<strong>{t.pricing.price}</strong>
						<span>{t.pricing.period}</span>
					</p>
				</div>
				<ul>
					{t.pricing.features.map((feature) => (
						<li key={feature}>
							<Check size={17} />
							{feature}
						</li>
					))}
				</ul>
				<a className="button primary-button" href={signUpUrl}>
					{t.nav.getStarted}
					<ArrowRight size={17} />
				</a>
			</article>
		</section>
	);
}
