import { ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate } from "react-router";
import { EmptyState } from "@/components/empty-state";
import { RuleChips } from "@/components/rule-chips";
import { TallyCard } from "@/components/tally-card";
import { TrailFeed, TrailListSkeleton } from "@/components/trail-feed";
import { TrailSheet } from "@/components/trail-sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { UsageMeter } from "@/components/usage-meter";
import { getResolvedLanguage } from "@/i18n";
import type { TallyRange } from "@/lib/format";
import {
	ONBOARDING_DISMISSED_KEY,
	shouldShowOnboarding,
} from "@/lib/onboarding";
import { useAccount, useRuleList, useTally, useTrailFeed } from "@/lib/queries";
import { useBrokenConnection } from "@/lib/reconnect";
import { cn } from "@/lib/utils";

export const meta = () => [{ title: "Home · CommentVia" }];

/** Home (spec §5.2): tally card, rule chips with sparklines, and the live Trail feed (latest 20, every 10 s). */
export default function HomeRoute() {
	const { t } = useTranslation();
	const locale = getResolvedLanguage();
	const [range, setRange] = useState<TallyRange>("today");
	const [openId, setOpenId] = useState<string | null>(null);
	const tally = useTally(range);
	const account = useAccount();
	const rules = useRuleList();
	const feed = useTrailFeed(20);
	const paused = useBrokenConnection() !== null;

	const noRules = rules.data?.rules.length === 0;
	const location = useLocation();
	const navigate = useNavigate();
	const ruleCount = rules.data?.rules.length;

	// New users go through onboarding until they have a rule or skip it (spec §5.1); `/plan` (Home + sheet) never.
	useEffect(() => {
		if (location.pathname !== "/") return;
		const dismissed = localStorage.getItem(ONBOARDING_DISMISSED_KEY) === "1";
		if (shouldShowOnboarding(ruleCount, dismissed)) {
			void navigate("/onboarding", { replace: true });
		}
	}, [location.pathname, ruleCount, navigate]);
	const rows = feed.data?.items ?? [];

	return (
		<>
			<h1 className="sr-only">{t("home.title")}</h1>
			<TallyCard
				data={tally.data}
				error={tally.isError}
				loading={tally.isPending}
				locale={locale}
				onRangeChange={setRange}
				onRetry={() => void tally.refetch()}
				paused={paused}
				range={range}
			>
				{account.data ? (
					<UsageMeter locale={locale} usage={account.data.usage} />
				) : null}
			</TallyCard>

			{noRules ? (
				<section className="cv-card">
					<EmptyState
						actionLabel={t("shell.newRule")}
						actionTo="/rules/new"
						body={t("empty.home.body")}
						title={t("empty.home.title")}
					/>
				</section>
			) : (
				<>
					<section aria-labelledby="home-rules" className="flex flex-col gap-3">
						<div className="flex items-center justify-between">
							<h2 className="text-base font-semibold text-ink" id="home-rules">
								{t("home.rules.title")}
							</h2>
							<Link
								className="text-sm font-semibold text-brand"
								to="/rules"
								viewTransition
							>
								{t("home.rules.all")}
							</Link>
						</div>
						{tally.data ? (
							<RuleChips locale={locale} rules={tally.data.rules} />
						) : (
							<div className="flex gap-3">
								<Skeleton className="h-[92px] w-56" />
								<Skeleton className="h-[92px] w-56" />
							</div>
						)}
					</section>

					<section
						aria-labelledby="home-feed"
						className="cv-card overflow-hidden"
					>
						<div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5">
							<h2
								className="flex items-center gap-2 text-base font-semibold text-ink"
								id="home-feed"
							>
								<span
									aria-hidden
									className={cn(
										"size-2 rounded-full",
										paused ? "bg-queued" : "cv-pulse bg-ok",
									)}
								/>
								{t("home.feed.title")}
							</h2>
							<Link
								className="inline-flex items-center gap-1 text-sm font-semibold text-brand"
								to="/trail"
								viewTransition
							>
								{t("home.feed.all")}
								<ArrowRight aria-hidden className="size-4 rtl:rotate-180" />
							</Link>
						</div>
						{feed.isError && !feed.data ? (
							<p className="px-5 py-6 text-sm text-fail-ink">
								{t("common.loadError")}{" "}
								<button
									className="font-semibold text-brand underline"
									onClick={() => void feed.refetch()}
									type="button"
								>
									{t("common.tryAgain")}
								</button>
							</p>
						) : feed.isPending ? (
							<TrailListSkeleton />
						) : rows.length === 0 ? (
							<EmptyState
								body={t("empty.trail.body")}
								className="py-8"
								title={t("empty.trail.title")}
							/>
						) : (
							<TrailFeed
								label={t("home.feed.title")}
								onOpen={setOpenId}
								rows={rows}
								rules={rules.data?.rules}
								trailDays={feed.data?.trailDays ?? 7}
							/>
						)}
					</section>
				</>
			)}
			<TrailSheet id={openId} locale={locale} onClose={() => setOpenId(null)} />
		</>
	);
}
