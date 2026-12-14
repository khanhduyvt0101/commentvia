import type { ReactNode } from "react";
import type { LegalDocument } from "./types";

const legalLinkPattern = /\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g;

// Legal copy is plain text; `[label](https://...)` becomes a link.
function renderLegalText(text: string): ReactNode {
	const parts: ReactNode[] = [];
	let last = 0;
	for (const match of text.matchAll(legalLinkPattern)) {
		const index = match.index ?? 0;
		parts.push(text.slice(last, index));
		parts.push(
			<a key={index} href={match[2]} rel="noopener noreferrer" target="_blank">
				{match[1]}
			</a>,
		);
		last = index + match[0].length;
	}
	if (parts.length === 0) return text;
	parts.push(text.slice(last));
	return parts;
}

export function LegalDocumentPage({ document }: { document: LegalDocument }) {
	return (
		<main className="legal-page" id="top">
			<header className="legal-hero">
				<h1>{document.title}</h1>
				{document.intro.map((paragraph) => (
					<p key={paragraph}>{paragraph}</p>
				))}
			</header>
			<div className="legal-content">
				{document.sections.map((section) => (
					<section key={section.title}>
						<h2>{section.title}</h2>
						{section.body?.map((paragraph) => (
							<p key={paragraph}>{renderLegalText(paragraph)}</p>
						))}
						{section.items ? (
							<ul>
								{section.items.map((item) => (
									<li key={item}>{renderLegalText(item)}</li>
								))}
							</ul>
						) : null}
					</section>
				))}
			</div>
			<p className="legal-updated">Last updated {document.lastUpdated}</p>
		</main>
	);
}
