import { ArrowRight } from "lucide-react";
import { useMemo, useState } from "react";
import type { Language, WebsiteTranslation } from "../i18n";
import { getLanguagePath } from "../site";
import { CheckerResults, useMatches } from "./checker-results";

/** The inline mini checker on the landing page (spec §3.5); the full tool is /<lang>/keyword-checker/. */
export function KeywordChecker({
	t,
	language,
}: {
	t: WebsiteTranslation;
	language: Language;
}) {
	const [keyword, setKeyword] = useState(t.checker.defaultKeyword);
	const keywords = useMemo(
		() => (keyword.trim() ? [keyword.trim()] : []),
		[keyword],
	);
	const { results, matched } = useMatches({
		keywords,
		comments: t.checker.samples,
		ignoreAccents: true,
		allowTypos: true,
	});
	return (
		<section className="section checker" id="checker" aria-labelledby="checker-title">
			<div className="checker-copy">
				<p className="kicker">{t.checker.kicker}</p>
				<h2 className="section-title" id="checker-title">
					{t.checker.title}
				</h2>
				<p className="section-body">{t.checker.body}</p>
				<a
					className="button ghost-button"
					href={`${getLanguagePath(language, "keyword-checker")}/`}
				>
					{t.checker.open}
					<ArrowRight className="flip-rtl" size={16} aria-hidden="true" />
				</a>
			</div>
			<div className="checker-box card">
				<label className="field">
					<span>{t.checker.keywordLabel}</span>
					<input
						value={keyword}
						maxLength={60}
						onChange={(event) => setKeyword(event.target.value)}
						autoComplete="off"
						spellCheck={false}
					/>
				</label>
				<CheckerResults t={t} results={results} matched={matched} />
			</div>
		</section>
	);
}
