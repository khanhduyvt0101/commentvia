import type { WebsiteTranslation } from "../i18n";
import "./faq.css";

export function Faq({ t }: { t: WebsiteTranslation }) {
	return (
		<section className="section faq" id="faq" aria-labelledby="faq-title">
			<h2 className="section-title" id="faq-title">
				{t.faq.title}
			</h2>
			<div className="faq-list">
				{t.faq.items.map(([question, answer]) => (
					<details key={question}>
						<summary>{question}</summary>
						<p>{answer}</p>
					</details>
				))}
			</div>
		</section>
	);
}
