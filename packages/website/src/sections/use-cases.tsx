import { Sparkles } from "lucide-react";
import type { WebsiteTranslation } from "../i18n";

export function UseCases({ t }: { t: WebsiteTranslation }) {
	return (
		<section className="feature-band" id="use-cases">
			<div className="section-heading">
				<h2>{t.useCases.title}</h2>
			</div>
			<div className="card-grid three">
				{t.useCases.items.map(([title, text]) => (
					<article className="feature-card" key={title}>
						<Sparkles size={21} />
						<h3>{title}</h3>
						<p>{text}</p>
					</article>
				))}
			</div>
		</section>
	);
}
