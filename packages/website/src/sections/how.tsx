import { Sparkles } from "lucide-react";
import type { WebsiteTranslation } from "../i18n";

export function How({ t }: { t: WebsiteTranslation }) {
	return (
		<section className="section-grid" id="how">
			<div className="section-copy">
				<span className="section-kicker">
					<Sparkles size={16} />
					{t.nav.how}
				</span>
				<h2>{t.workflow.title}</h2>
				<p>{t.workflow.body}</p>
			</div>
			<div className="step-stack">
				{t.workflow.steps.map(([title, text], index) => (
					<article className="workflow-step" key={title}>
						<span>{index + 1}</span>
						<div>
							<h3>{title}</h3>
							<p>{text}</p>
						</div>
					</article>
				))}
			</div>
		</section>
	);
}
