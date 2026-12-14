import type { Rule } from "@commentvia/api-client";
import { useTranslation } from "react-i18next";
import { CaptionHelper } from "@/components/caption-helper";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { PrimaryButton } from "./step-connect";

/**
 * Step 4 (spec §5.1): the saved rule with a pulsing "Listening" dot (1.6 s; `.cv-pulse` stops under reduced motion),
 * or "Paused" when Instagram is not connected yet; the caption line to copy (kept for later when paused); "Go to Home".
 */
export function StepLive({
	rule,
	saving,
	failed,
	onRetry,
	onHome,
}: {
	rule: Rule | undefined;
	saving: boolean;
	failed: boolean;
	onRetry: () => void;
	onHome: () => void;
}) {
	const { t } = useTranslation();
	const live = Boolean(rule?.live);

	return (
		<div className="grid gap-6">
			<h1 className="text-[clamp(2rem,6vw,2.75rem)] leading-[1.04] font-[760] tracking-[-0.035em] text-ink">
				{rule && !live
					? t("onboarding.live.titlePaused")
					: t("onboarding.live.title")}
			</h1>
			{failed ? (
				<div className="grid gap-3">
					<p className="text-sm text-fail-ink" role="alert">
						{t("onboarding.live.error")}
					</p>
					<PrimaryButton label={t("common.tryAgain")} onClick={onRetry} />
				</div>
			) : !rule || saving ? (
				<div className="grid gap-2" role="status">
					<span className="sr-only">{t("onboarding.live.saving")}</span>
					<Skeleton className="h-28 w-full rounded-[20px]" />
				</div>
			) : (
				<article
					className="cv-card grid gap-2.5 p-5"
					style={{ viewTransitionName: `rule-${rule.id}` }}
				>
					<span
						className={cn(
							"inline-flex h-7 w-fit items-center gap-2 rounded-full px-3 text-xs font-semibold whitespace-nowrap",
							live ? "bg-ok/12 text-ok-ink" : "bg-held/15 text-held-ink",
						)}
					>
						<span
							aria-hidden
							className={cn(
								"size-2 rounded-full",
								live ? "cv-pulse bg-ok" : "bg-held",
							)}
						/>
						{live
							? t("onboarding.live.listening")
							: t("onboarding.live.pausedShort")}
					</span>
					<h2 className="text-lg font-semibold tracking-[-0.01em] text-ink">
						{rule.name}
					</h2>
					{live ? null : (
						<p className="text-sm text-ink-muted">
							{t("onboarding.live.pausedNote")}
						</p>
					)}
					<p className="text-sm text-ink-muted">
						{t("onboarding.live.keywords", {
							keywords: rule.keywords.join(", "),
						})}
					</p>
					<p className="line-clamp-2 text-sm leading-6 text-ink">
						{rule.dmMessage}
					</p>
				</article>
			)}
			{rule ? (
				<section className="grid gap-2">
					<h2 className="text-sm font-semibold text-ink">
						{live
							? t("onboarding.live.captionTitle")
							: t("onboarding.live.captionLater")}
					</h2>
					<CaptionHelper keyword={rule.keywords[0]} />
				</section>
			) : null}
			<PrimaryButton
				disabled={!rule}
				label={t("onboarding.live.home")}
				onClick={onHome}
			/>
		</div>
	);
}
