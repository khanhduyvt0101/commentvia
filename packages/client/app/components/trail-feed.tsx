import type { Rule, TrailRow as TrailRowData } from "@commentvia/api-client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Skeleton } from "@/components/ui/skeleton";
import { type RuleMatchInfo, TrailRow } from "./trail-row";

/** At most this many rows play the entrance per refresh; the rest appear at once (spec §5.3). */
export const MAX_ANIMATED_ROWS = 5;
/** `aria-live` announces new comments at most once per this many ms (spec §7). */
const ANNOUNCE_EVERY_MS = 30_000;

/** Rule id -> keywords/options, for highlighting the keyword in each comment client-side. */
export const useRuleMatchMap = (rules: Rule[] | undefined) =>
	useMemo(() => {
		const map = new Map<string, RuleMatchInfo>();
		for (const rule of rules ?? []) {
			map.set(rule.id, {
				keywords: rule.keywords,
				matchOptions: rule.matchOptions,
			});
		}
		return map;
	}, [rules]);

/** Which rows are new since the last render (first load: the first rows), capped at MAX_ANIMATED_ROWS. */
function useEnteringRows(rows: TrailRowData[]) {
	const seen = useRef<Set<string> | null>(null);
	const [entering, setEntering] = useState<Set<string>>(new Set());
	const [fresh, setFresh] = useState(0);

	useEffect(() => {
		const first = seen.current === null;
		const known = seen.current ?? new Set<string>();
		const added = rows.filter((row) => !known.has(row.id));
		seen.current = new Set([...known, ...rows.map((row) => row.id)]);
		setEntering(
			new Set(added.slice(0, MAX_ANIMATED_ROWS).map((row) => row.id)),
		);
		if (!first && added.length) setFresh((count) => count + added.length);
	}, [rows]);

	return { entering, fresh, resetFresh: () => setFresh(0) };
}

/** Polite live region: "N new comments", at most once every 30 s (pending counts carry over). */
function LiveAnnouncer({
	fresh,
	onAnnounced,
}: {
	fresh: number;
	onAnnounced: () => void;
}) {
	const { t } = useTranslation();
	const last = useRef(0);
	const [message, setMessage] = useState("");

	useEffect(() => {
		if (!fresh) return;
		const wait = Math.max(0, last.current + ANNOUNCE_EVERY_MS - Date.now());
		const timer = setTimeout(() => {
			last.current = Date.now();
			setMessage(t("trail.newComments", { n: fresh }));
			onAnnounced();
		}, wait);
		return () => clearTimeout(timer);
	}, [fresh, onAnnounced, t]);

	return (
		<p aria-live="polite" className="sr-only">
			{message}
		</p>
	);
}

export function TrailListSkeleton({ rows = 5 }: { rows?: number }) {
	return (
		<ul aria-hidden className="divide-y divide-line">
			{Array.from({ length: rows }, (_, index) => (
				<li className="flex items-center gap-3 px-4 py-3.5" key={index}>
					<Skeleton className="size-9 rounded-full" />
					<div className="flex flex-1 flex-col gap-2">
						<Skeleton className="h-3 w-28" />
						<Skeleton className="h-3 w-3/4" />
					</div>
					<Skeleton className="h-7 w-20 rounded-full" />
				</li>
			))}
		</ul>
	);
}

/** The Trail list used by Home (latest 20) and /trail (filtered pages). */
export function TrailFeed({
	rows,
	rules,
	trailDays,
	onOpen,
	label,
}: {
	rows: TrailRowData[];
	rules: Rule[] | undefined;
	trailDays: number;
	onOpen: (id: string) => void;
	label: string;
}) {
	const ruleMap = useRuleMatchMap(rules);
	const { entering, fresh, resetFresh } = useEnteringRows(rows);
	// Queue position per queued row: the oldest queued comment goes first.
	const queuePositions = useMemo(() => {
		const queued = rows
			.filter((row) => row.status === "queued" && !row.locked)
			.reverse();
		return new Map(queued.map((row, index) => [row.id, index + 1]));
	}, [rows]);

	return (
		<>
			<LiveAnnouncer fresh={fresh} onAnnounced={resetFresh} />
			<ul aria-label={label}>
				{rows.map((row) => (
					<TrailRow
						animate={entering.has(row.id)}
						key={row.id}
						onOpen={onOpen}
						queuePosition={queuePositions.get(row.id)}
						row={row}
						rule={row.ruleId ? ruleMap.get(row.ruleId) : undefined}
						trailDays={trailDays}
					/>
				))}
			</ul>
		</>
	);
}
