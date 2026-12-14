import { countBucket } from "@commentvia/util/events";
import { type CommentMatch, matchComment } from "@commentvia/util/match";
import { useEffect, useMemo } from "react";
import { fill, type WebsiteTranslation } from "../i18n";
import { track } from "../telemetry";
import "./keyword-checker.css";

export type CheckerInput = {
	keywords: string[];
	comments: string[];
	ignoreAccents: boolean;
	allowTypos: boolean;
};

/** Runs the same matcher as the server (`@commentvia/util/match`) over each comment line. */
export function useMatches(input: CheckerInput) {
	const { keywords, comments, ignoreAccents, allowTypos } = input;
	const results = useMemo(
		() =>
			comments.map((comment) => ({
				comment,
				match:
					keywords.length > 0
						? matchComment(comment, { keywords, ignoreAccents, allowTypos })
						: null,
			})),
		[keywords, comments, ignoreAccents, allowTypos],
	);
	const matched = results.filter((result) => result.match).length;

	// Event `keyword_checked` (count bucket only, never the text), once the visitor stops typing.
	useEffect(() => {
		const id = window.setTimeout(
			() => track("keyword_checked", { result_bucket: countBucket(matched) }),
			1500,
		);
		return () => window.clearTimeout(id);
	}, [matched]);

	return { results, matched };
}

function Highlighted({ text, match }: { text: string; match: CommentMatch }) {
	return (
		<>
			{text.slice(0, match.start)}
			<mark>{text.slice(match.start, match.end)}</mark>
			{text.slice(match.end)}
		</>
	);
}

export function CheckerResults({
	t,
	results,
	matched,
}: {
	t: WebsiteTranslation;
	results: { comment: string; match: CommentMatch | null }[];
	matched: number;
}) {
	return (
		<div className="checker-results">
			<p className="checker-count" aria-live="polite">
				{fill(t.checker.count, { matched, total: results.length })}
			</p>
			<ul>
				{results.map(({ comment, match }, index) => (
					<li
						// biome-ignore lint/suspicious/noArrayIndexKey: lines can repeat; order is the identity
						key={index}
						className="checker-line"
						data-kind={match?.kind ?? "none"}
					>
						<span className="checker-text">
							{match ? <Highlighted text={comment} match={match} /> : comment}
						</span>
						<span className="checker-chip">
							{t.checker.kinds[match?.kind ?? "none"]}
						</span>
					</li>
				))}
			</ul>
		</div>
	);
}
