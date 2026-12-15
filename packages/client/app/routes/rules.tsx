import { appErrorOf } from "@commentvia/api-client";
import { Plus } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { EmptyState } from "@/components/empty-state";
import { RuleCard } from "@/components/rule-card";
import { Skeleton } from "@/components/ui/skeleton";
import { UpgradePrompt } from "@/components/upgrade-prompt";
import { getResolvedLanguage } from "@/i18n";
import { useRuleList, useRuleThumbnails, useSetRuleLive } from "@/lib/queries";
import { useBrokenConnection } from "@/lib/reconnect";

export const meta = () => [{ title: "Rules · CommentVia" }];

/**
 * Rules list (spec §5.4): cards with keyword chips, today's numbers and the live switch. Over the Free plan's live
 * limit the switch opens an inline upgrade card under that rule instead of an error.
 */
export default function RulesRoute() {
	const { t } = useTranslation();
	const locale = getResolvedLanguage();
	const list = useRuleList();
	const setLive = useSetRuleLive();
	const [limitFor, setLimitFor] = useState<string | null>(null);
	const [failedFor, setFailedFor] = useState<string | null>(null);
	const data = list.data;
	const paused = useBrokenConnection() !== null;
	const thumbnails = useRuleThumbnails(
		data?.rules.map((rule) => rule.mediaId) ?? [],
	);

	const toggle = (id: string, live: boolean) => {
		setLimitFor(null);
		setFailedFor(null);
		if (
			live &&
			data?.liveLimit !== null &&
			data &&
			data.liveCount >= (data.liveLimit ?? Infinity)
		) {
			// Known before asking: show the upgrade card straight away.
			setLimitFor(id);
			return;
		}
		setLive.mutate(
			{ id, live },
			{
				onError: (error) => {
					if (appErrorOf(error)?.code === "rule_limit") setLimitFor(id);
					else setFailedFor(id);
				},
			},
		);
	};

	return (
		<>
			<div className="flex flex-wrap items-end justify-between gap-3">
				<div className="flex flex-col gap-1">
					<h1 className="text-[clamp(1.6rem,4vw,2.1rem)] leading-tight font-[680] tracking-[-0.025em] text-ink">
						{t("rulesList.title")}
					</h1>
					{data ? (
						<p className="cv-num text-sm text-ink-muted">
							{data.liveLimit === null
								? t("rulesList.liveCountUnlimited", { live: data.liveCount })
								: t("rulesList.liveCount", {
										live: data.liveCount,
										limit: data.liveLimit,
									})}
							{paused ? (
								<span className="font-semibold text-fail-ink">
									{" · "}
									{t("rulesList.dmsPaused")}
								</span>
							) : null}
						</p>
					) : null}
				</div>
				<Link
					className="hidden h-11 items-center gap-2 rounded-xl bg-brand-fill px-4 text-sm font-semibold text-on-accent sm:inline-flex"
					to="/rules/new"
					viewTransition
				>
					<Plus aria-hidden className="size-4" />
					{t("shell.newRule")}
				</Link>
			</div>

			{list.isError && !data ? (
				<p className="text-sm text-fail-ink">
					{t("common.loadError")}{" "}
					<button
						className="font-semibold text-brand underline"
						onClick={() => void list.refetch()}
						type="button"
					>
						{t("common.tryAgain")}
					</button>
				</p>
			) : !data ? (
				<ul aria-hidden className="grid gap-3 md:grid-cols-2">
					{[0, 1, 2, 3].map((index) => (
						<li key={index}>
							<Skeleton className="h-[124px] w-full rounded-[20px]" />
						</li>
					))}
				</ul>
			) : data.rules.length === 0 ? (
				<section className="cv-card">
					<EmptyState
						actionLabel={t("shell.newRule")}
						actionTo="/rules/new"
						body={t("empty.rules.body")}
						title={t("empty.rules.title")}
					/>
				</section>
			) : (
				<ul className="grid items-start gap-3 md:grid-cols-2">
					{data.rules.map((rule) => (
						<RuleCard
							key={rule.id}
							locale={locale}
							onToggle={(live) => toggle(rule.id, live)}
							paused={paused}
							pending={setLive.isPending && setLive.variables?.id === rule.id}
							rule={rule}
							thumbnailUrl={
								rule.mediaId ? thumbnails.get(rule.mediaId) : undefined
							}
						>
							{limitFor === rule.id ? (
								<UpgradePrompt
									body={t("upgrade.ruleLimit.body", {
										limit: data.liveLimit ?? 3,
									})}
									moment="rule_limit"
									onDismiss={() => setLimitFor(null)}
									title={t("upgrade.ruleLimit.title")}
								/>
							) : null}
							{failedFor === rule.id ? (
								<p className="px-1 text-sm text-fail-ink" role="alert">
									{t("rulesList.toggleFailed")}
								</p>
							) : null}
						</RuleCard>
					))}
				</ul>
			)}
		</>
	);
}
