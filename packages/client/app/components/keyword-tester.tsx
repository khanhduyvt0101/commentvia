import { type CommentMatch, matchComment } from "@commentvia/util";
import { CircleCheck, CircleSlash } from "lucide-react";
import { useEffect, useId, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { sampleComments } from "@/lib/rule-form";
import { prefersReducedMotion, tk } from "@/lib/tokens";
import { cn } from "@/lib/utils";

interface Options {
	keywords: string[];
	ignoreAccents: boolean;
	allowTypos: boolean;
}

/** The match chip: exact / accent / typo / no match, always icon + label (§2.1). */
export function MatchChip({ match }: { match: CommentMatch | null }) {
	const { t } = useTranslation();
	return (
		<span
			className={cn(
				"inline-flex h-6 shrink-0 items-center gap-1 rounded-full border px-2 text-xs font-medium",
				tk.line,
				match ? tk.okInk : tk.muted,
			)}
		>
			{match ? (
				<CircleCheck aria-hidden className="size-3.5" />
			) : (
				<CircleSlash aria-hidden className="size-3.5" />
			)}
			{t(`editor.tester.kind.${match?.kind ?? "none"}`)}
		</span>
	);
}

/** Comment text with the matched span marked; the mark sweeps in over 180 ms when it changes (§5.5). */
export function Highlighted({
	text,
	match,
}: {
	text: string;
	match: CommentMatch | null;
}) {
	const markRef = useRef<HTMLElement>(null);
	const key = match ? `${match.start}:${match.end}:${text}` : "";

	useEffect(() => {
		const mark = markRef.current;
		if (!key || !mark || prefersReducedMotion()) return;
		mark.animate(
			[{ backgroundSize: "0% 100%" }, { backgroundSize: "100% 100%" }],
			{ duration: 180, easing: "cubic-bezier(.2,.8,.2,1)" },
		);
	}, [key]);

	if (!match) return <span>{text}</span>;
	return (
		<span>
			{text.slice(0, match.start)}
			<mark
				className={cn(
					"rounded-[4px] bg-no-repeat px-0.5 font-semibold",
					tk.ink,
					"bg-transparent bg-[linear-gradient(var(--accent-soft),var(--accent-soft))] [background-size:100%_100%]",
				)}
				ref={markRef}
			>
				{text.slice(match.start, match.end)}
			</mark>
			{text.slice(match.end)}
		</span>
	);
}

/** Keeps `{{keyword}}` in the template; the helper puts the (possibly misspelled) keyword in. */
const placeholder = { keyword: "{{keyword}}" };

const run = (comment: string, options: Options) =>
	options.keywords.length && comment.trim()
		? matchComment(comment, options)
		: null;

/**
 * Live keyword tester (§5.5): a "Try a comment" field plus three sample comments from localized templates; every
 * keystroke reruns `matchComment` (the same function the server uses).
 */
export function KeywordTester({
	options,
	comment,
	onCommentChange,
}: {
	options: Options;
	comment: string;
	onCommentChange: (value: string) => void;
}) {
	const { t } = useTranslation();
	const id = useId();
	const samples = useMemo(
		() =>
			sampleComments(options.keywords[0] ?? "", {
				exact: t("editor.tester.sampleExact", placeholder),
				variant: t("editor.tester.sampleVariant", placeholder),
				none: t("editor.tester.sampleNone"),
			}),
		[options.keywords, t],
	);
	const typed = run(comment, options);

	return (
		<div
			className={cn(
				"grid gap-3 rounded-[16px] border p-3 sm:p-4",
				tk.line,
				tk.paper,
			)}
		>
			<label className={cn("text-sm font-medium", tk.ink)} htmlFor={id}>
				{t("editor.tester.label")}
			</label>
			<textarea
				className={cn(
					"min-h-20 resize-y p-3 text-base sm:text-sm",
					tk.control,
					tk.focus,
				)}
				id={id}
				maxLength={2200}
				onChange={(event) => onCommentChange(event.target.value)}
				placeholder={t("editor.tester.placeholder")}
				value={comment}
			/>
			{comment.trim() ? (
				<div
					aria-live="polite"
					className={cn(
						"flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-brand px-3 py-2.5 text-sm",
						tk.raised,
						tk.ink,
					)}
				>
					<Highlighted match={typed} text={comment} />
					<MatchChip match={typed} />
				</div>
			) : null}
			{samples.length ? (
				<ul className="grid gap-2" aria-label={t("editor.tester.samples")}>
					{samples.map((sample) => {
						const match = run(sample, options);
						return (
							<li
								className={cn(
									"flex flex-wrap items-center justify-between gap-2 rounded-[12px] border px-3 py-2.5 text-sm",
									tk.line,
									tk.raised,
									tk.ink,
								)}
								key={sample}
							>
								<Highlighted match={match} text={sample} />
								<MatchChip match={match} />
							</li>
						);
					})}
				</ul>
			) : (
				<p className={cn("text-[13px]", tk.muted)}>
					{t("editor.tester.empty")}
				</p>
			)}
		</div>
	);
}
