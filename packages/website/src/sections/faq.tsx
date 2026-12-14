import type { WebsiteTranslation } from "../i18n";

export function Faq({ t }: { t: WebsiteTranslation }) {
	return (
		<section className="faq-section" id="faq">
			<h2>{t.faq.title}</h2>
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
