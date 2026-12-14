import type { TrailRow as TrailRowData } from "@commentvia/api-client";
import { matchComment } from "@commentvia/util/match";
import { Lock, MessageCircle, Send } from "lucide-react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import {
	heldDaysLeft,
	queueEta,
	reasonKey,
	relativeTime,
	splitHighlight,
} from "@/lib/format";
import { dynKey, tDyn } from "@/lib/i18n-keys";
import { cn } from "@/lib/utils";
import { StatusChip } from "./status-chip";

export type RuleMatchInfo = {
	keywords: string[];
	matchOptions: {
		ignoreAccents: boolean;
		allowTypos: boolean;
		locale?: string;
	};
};

/** Comment text with the matched keyword in a `<mark>` (client-side `matchComment`, same matcher as the server). */
export function HighlightedComment({
	text,
	rule,
	span,
}: {
	text: string;
	rule?: RuleMatchInfo;
	span?: { start: number; end: number } | null;
}) {
	const parts = useMemo(() => {
		const found =
			span ??
			(rule
				? matchComment(text, {
						keywords: rule.keywords,
						ignoreAccents: rule.matchOptions.ignoreAccents,
						allowTypos: rule.matchOptions.allowTypos,
						locale: rule.matchOptions.locale,
					})
				: null);
		return splitHighlight(text, found);
	}, [text, rule, span]);
	if (!parts) return <>{text}</>;
	return (
		<>
			{parts[0]}
			<mark className="cv-mark">{parts[1]}</mark>
			{parts[2]}
		</>
	);
}

/** One line of detail under the status: ETA, days left, or the translated reason. */
export function useStatusDetail(row: TrailRowData, queuePosition?: number) {
	const { t } = useTranslation();
	if (row.status === "queued") {
		if (!queuePosition) return t("trail.detail.queued");
		const eta = queueEta(queuePosition);
		return eta.key === "eta.minutes"
			? t("trail.detail.queuedMinutes", { minutes: eta.count })
			: t("trail.detail.queuedSoon");
	}
	if (row.status === "held") {
		return t("trail.detail.held", { days: heldDaysLeft(row.receivedAt) });
	}
	if (row.status === "expired") return t("trail.detail.expired");
	const key = reasonKey(row.reason);
	return key ? t(dynKey(key)) : null;
}

export function TimeAgo({ at, className }: { at: string; className?: string }) {
	const { t } = useTranslation();
	const rel = relativeTime(at);
	return (
		<time
			className={cn("cv-num", className)}
			dateTime={at}
			title={new Date(at).toLocaleString()}
		>
			{rel.key === "time.justNow"
				? t("time.justNow")
				: tDyn(t, rel.key, { n: rel.count })}
		</time>
	);
}

/** The curved connector between the comment and the DM (draws in on entrance). */
function Connector() {
	return (
		<svg
			aria-hidden
			className="cv-connector h-5 w-10 text-ink-muted/60"
			fill="none"
			viewBox="0 0 40 20"
		>
			<path
				d="M2 14 C 12 2, 26 2, 36 10"
				pathLength={1}
				stroke="currentColor"
				strokeLinecap="round"
				strokeWidth={1.5}
			/>
			<path
				d="M33 6.5 L37 10.5 L32 12"
				stroke="currentColor"
				strokeLinecap="round"
				strokeWidth={1.5}
			/>
		</svg>
	);
}

function LockedRow({ trailDays }: { trailDays: number }) {
	const { t } = useTranslation();
	return (
		<div className="relative flex min-h-16 items-center gap-3 px-4 py-3">
			<div aria-hidden className="cv-locked flex flex-1 items-center gap-3">
				<span className="size-9 rounded-full bg-line" />
				<span className="h-3 w-24 rounded bg-line" />
				<span className="h-3 flex-1 rounded bg-line" />
				<span className="h-6 w-16 rounded-full bg-line" />
			</div>
			<Link
				className="absolute inset-0 flex items-center justify-center gap-2 text-sm font-semibold text-brand"
				to="/plan"
				viewTransition
			>
				<Lock aria-hidden className="size-4" />
				{t("trail.locked", { days: trailDays })}
			</Link>
		</div>
	);
}

/**
 * A Delivery Trail row (spec §5.3): handle · comment with the keyword marked · connector · DM chip (rule) · status
 * chip · time. `animate` plays the entrance (max 5 rows per refresh, decided by the list).
 */
export function TrailRow({
	row,
	rule,
	animate,
	queuePosition,
	trailDays,
	onOpen,
}: {
	row: TrailRowData;
	rule?: RuleMatchInfo;
	animate?: boolean;
	queuePosition?: number;
	trailDays: number;
	onOpen: (id: string) => void;
}) {
	const { t } = useTranslation();
	const detail = useStatusDetail(row, queuePosition);

	return (
		<li
			className={cn(
				"border-b border-line last:border-b-0",
				animate && "cv-row-enter",
			)}
		>
			<div>
				{row.locked ? (
					<LockedRow trailDays={trailDays} />
				) : (
					<button
						className="grid min-h-16 w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 px-4 py-3 text-start transition-colors duration-[var(--d-fast)] hover:bg-accent md:grid-cols-[auto_minmax(0,1fr)_2.5rem_minmax(0,11rem)_auto_4rem]"
						onClick={() => onOpen(row.id)}
						type="button"
					>
						<span className="cv-bubble grid size-9 place-items-center rounded-full bg-paper text-ink-muted ring-1 ring-line">
							<MessageCircle
								aria-hidden
								className="size-4"
								strokeWidth={1.75}
							/>
						</span>
						<span className="cv-bubble flex min-w-0 flex-col">
							<span className="flex min-w-0 items-baseline gap-2">
								<span className="truncate text-sm font-semibold text-ink">
									@{row.handle}
								</span>
								<TimeAgo
									at={row.receivedAt}
									className="shrink-0 text-xs text-ink-muted md:hidden"
								/>
							</span>
							<span className="truncate text-sm text-ink-muted">
								<HighlightedComment rule={rule} text={row.comment ?? ""} />
							</span>
							{detail ? (
								<span className="truncate text-xs text-ink-muted md:hidden">
									{detail}
								</span>
							) : null}
						</span>
						<span className="hidden md:block">
							<Connector />
						</span>
						<span className="cv-dm-chip hidden min-w-0 items-center gap-1.5 rounded-full bg-brand-soft/60 px-2.5 py-1 text-xs font-medium text-ink md:inline-flex">
							<Send
								aria-hidden
								className="size-3.5 shrink-0 text-brand"
								strokeWidth={1.75}
							/>
							<span className="truncate">
								{row.ruleName ?? t("trail.noRule")}
							</span>
						</span>
						<span className="flex flex-col items-end gap-0.5">
							<StatusChip status={row.status} />
							{detail ? (
								<span className="hidden max-w-48 truncate text-xs text-ink-muted md:block">
									{detail}
								</span>
							) : null}
						</span>
						<TimeAgo
							at={row.receivedAt}
							className="hidden text-end text-xs text-ink-muted md:block"
						/>
					</button>
				)}
			</div>
		</li>
	);
}
