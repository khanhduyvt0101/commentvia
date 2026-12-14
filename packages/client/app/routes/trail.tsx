import { appErrorOf } from "@commentvia/api-client";
import { Download, List, Loader2, TrendingUp } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";
import { EmptyState } from "@/components/empty-state";
import { FunnelView } from "@/components/funnel-view";
import { TrailFeed, TrailListSkeleton } from "@/components/trail-feed";
import {
	STATUS_FILTERS,
	type StatusFilter,
	TrailFilters,
} from "@/components/trail-filters";
import { TrailSheet } from "@/components/trail-sheet";
import { UpgradePrompt } from "@/components/upgrade-prompt";
import { getResolvedLanguage } from "@/i18n";
import type { TallyRange } from "@/lib/format";
import {
	type TrailFilter,
	useAccount,
	useExportTrailCsv,
	useRuleList,
	useTally,
	useTrailList,
} from "@/lib/queries";
import { track } from "@/lib/telemetry";
import { cn } from "@/lib/utils";

export const meta = () => [{ title: "Delivery Trail · CommentVia" }];

const download = (filename: string, csv: string) => {
	const url = URL.createObjectURL(
		new Blob([csv], { type: "text/csv;charset=utf-8" }),
	);
	const link = document.createElement("a");
	link.href = url;
	link.download = filename;
	link.click();
	setTimeout(() => URL.revokeObjectURL(url), 1_000);
};

/** Delivery Trail (spec §5.3): every matched comment and what happened to it; `?view=funnel` for the funnel. */
export default function TrailRoute() {
	const { t } = useTranslation();
	const locale = getResolvedLanguage();
	const [params, setParams] = useSearchParams();
	const view = params.get("view") === "funnel" ? "funnel" : "list";
	const statusParam = params.get("status") as StatusFilter | null;
	const status: StatusFilter =
		statusParam && STATUS_FILTERS.includes(statusParam) ? statusParam : "all";
	const ruleId = params.get("rule") ?? "";
	const [handle, setHandle] = useState(params.get("q") ?? "");
	const deferredHandle = useDeferredValue(handle.trim());
	const [range, setRange] = useState<TallyRange>("7d");
	const [openId, setOpenId] = useState<string | null>(null);
	const [upgrade, setUpgrade] = useState(false);

	const filter = useMemo<TrailFilter>(
		() => ({
			status: status === "all" ? undefined : [status],
			ruleId: ruleId || undefined,
			handle: deferredHandle || undefined,
		}),
		[status, ruleId, deferredHandle],
	);
	const rules = useRuleList();
	const account = useAccount();
	const list = useTrailList(filter);
	const tally = useTally(range, view === "funnel");
	const exportCsv = useExportTrailCsv();
	const rows = useMemo(
		() => list.data?.pages.flatMap((page) => page.items) ?? [],
		[list.data],
	);
	const trailDays = list.data?.pages[0]?.trailDays ?? 7;
	const canExport = account.data?.entitlements.limits.funnelExport;

	const setParam = (key: string, value: string | null) =>
		setParams(
			(prev) => {
				const next = new URLSearchParams(prev);
				if (value) next.set(key, value);
				else next.delete(key);
				return next;
			},
			{ replace: true, viewTransition: key === "view" },
		);

	const onExport = () =>
		exportCsv.mutate(filter, {
			onSuccess: (result) => {
				download(result.filename, result.csv);
				track("trail_exported", {});
			},
			onError: (error) => {
				if (appErrorOf(error)?.code === "pro_required") setUpgrade(true);
			},
		});

	return (
		<>
			<div className="flex flex-wrap items-center justify-between gap-3 sm:items-end">
				<div className="flex min-w-0 flex-col gap-1">
					<h1 className="text-[clamp(1.6rem,4vw,2.1rem)] leading-tight font-[680] tracking-[-0.025em] text-ink">
						{t("trail.title")}
					</h1>
					{/* Phone: hidden so the first rows sit above the fold (Fable review). */}
					<p className="hidden text-sm text-ink-muted sm:block">
						{t("trail.subtitle", { days: trailDays })}
					</p>
				</div>
				<div className="flex items-center gap-2">
					<div
						className="inline-flex rounded-xl bg-raised p-1 ring-1 ring-line"
						role="radiogroup"
						aria-label={t("trail.view.label")}
					>
						{(["list", "funnel"] as const).map((value) => {
							const Icon = value === "list" ? List : TrendingUp;
							return (
								<button
									aria-checked={view === value}
									className={cn(
										"inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-ink-muted",
										view === value && "bg-brand-soft text-ink",
									)}
									key={value}
									onClick={() =>
										setParam("view", value === "funnel" ? "funnel" : null)
									}
									role="radio"
									type="button"
								>
									<Icon aria-hidden className="size-4" />
									<span className="max-sm:sr-only">
										{t(
											value === "list"
												? "trail.view.list"
												: "trail.view.funnel",
										)}
									</span>
								</button>
							);
						})}
					</div>
					<button
						className="inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-xl bg-raised px-3 text-sm font-semibold text-ink ring-1 ring-line disabled:opacity-60 sm:px-3.5"
						disabled={exportCsv.isPending}
						onClick={onExport}
						type="button"
					>
						{exportCsv.isPending ? (
							<Loader2 aria-hidden className="size-4 animate-spin" />
						) : (
							<Download aria-hidden className="size-4" />
						)}
						<span className="max-sm:sr-only">{t("trail.export")}</span>
						{canExport === false ? (
							<span className="rounded-full bg-brand-fill px-1.5 py-0.5 text-[10px] font-bold text-on-accent">
								PRO
							</span>
						) : null}
					</button>
				</div>
			</div>

			{upgrade ? (
				<UpgradePrompt
					body={t("upgrade.export.body")}
					moment="trail"
					onDismiss={() => setUpgrade(false)}
					title={t("upgrade.export.title")}
				/>
			) : null}
			{exportCsv.isError && !upgrade ? (
				<p className="text-sm text-fail-ink">{t("common.loadError")}</p>
			) : null}

			{view === "funnel" ? (
				<>
					<FunnelView
						locale={locale}
						onRange={setRange}
						range={range}
						rules={canExport ? rules.data?.rules : undefined}
						tally={tally.data}
					/>
					{canExport === false ? (
						<UpgradePrompt
							body={t("upgrade.funnel.body")}
							moment="trail"
							title={t("upgrade.funnel.title")}
						/>
					) : null}
				</>
			) : (
				<>
					<TrailFilters
						handle={handle}
						onHandle={(value) => {
							setHandle(value);
							setParam("q", value.trim() || null);
						}}
						onRule={(value) => setParam("rule", value || null)}
						onStatus={(value) =>
							setParam("status", value === "all" ? null : value)
						}
						ruleId={ruleId}
						rules={rules.data?.rules}
						status={status}
					/>
					<section className="cv-card overflow-hidden">
						{list.isError && !list.data ? (
							<p className="px-5 py-6 text-sm text-fail-ink">
								{t("common.loadError")}{" "}
								<button
									className="font-semibold text-brand underline"
									onClick={() => void list.refetch()}
									type="button"
								>
									{t("common.tryAgain")}
								</button>
							</p>
						) : list.isPending ? (
							<TrailListSkeleton rows={8} />
						) : rows.length === 0 ? (
							<EmptyState
								body={
									filter.status || filter.ruleId || filter.handle
										? undefined
										: t("empty.trail.body")
								}
								title={
									filter.status || filter.ruleId || filter.handle
										? t("trail.noResults")
										: t("empty.trail.title")
								}
							/>
						) : (
							<TrailFeed
								label={t("trail.title")}
								onOpen={setOpenId}
								rows={rows}
								rules={rules.data?.rules}
								trailDays={trailDays}
							/>
						)}
					</section>
					{list.hasNextPage ? (
						<button
							className="mx-auto h-11 rounded-xl bg-raised px-5 text-sm font-semibold text-ink ring-1 ring-line disabled:opacity-60"
							disabled={list.isFetchingNextPage}
							onClick={() => void list.fetchNextPage()}
							type="button"
						>
							{list.isFetchingNextPage ? t("trail.loading") : t("trail.more")}
						</button>
					) : null}
				</>
			)}
			<TrailSheet id={openId} locale={locale} onClose={() => setOpenId(null)} />
		</>
	);
}
