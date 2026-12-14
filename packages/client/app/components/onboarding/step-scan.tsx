import type { ScanPayload } from "@commentvia/api-client";
import { Clock } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { CaptionHelper } from "@/components/caption-helper";
import { DigitRoll } from "@/components/digit-roll";
import { Skeleton } from "@/components/ui/skeleton";
import { getResolvedLanguage } from "@/i18n";
import { cn } from "@/lib/utils";
import { PrimaryButton } from "./step-connect";

/**
 * Step 3, the missed-comment scan (spec §5.1, mockup feature-scan-v2): a dry-run count of the last 7 days with the
 * template keywords. Real numbers only; replies go to new comments from now on (docs/meta-behaviour.md).
 */
export function StepScan({
	keyword,
	result,
	loading,
	failed,
	onRetry,
	onContinue,
}: {
	keyword: string;
	result: ScanPayload | undefined;
	loading: boolean;
	failed: boolean;
	onRetry: () => void;
	onContinue: () => void;
}) {
	const { t } = useTranslation();
	const locale = getResolvedLanguage();
	const [shown, setShown] = useState(0);
	const people = result?.people ?? 0;
	useEffect(() => setShown(people), [people]);

	if (failed) {
		return (
			<div className="grid gap-4">
				<Title text={t("onboarding.scan.title")} />
				<p className="text-sm text-fail-ink" role="alert">
					{t("onboarding.scan.error")}
				</p>
				<div className="flex flex-wrap gap-3">
					<PrimaryButton label={t("common.tryAgain")} onClick={onRetry} />
					<button
						className="h-12 px-3 text-sm font-semibold text-brand"
						onClick={onContinue}
						type="button"
					>
						{t("onboarding.scan.skip")}
					</button>
				</div>
			</div>
		);
	}
	if (loading || !result) {
		return (
			<div className="grid gap-4" role="status">
				<Title text={t("onboarding.scan.title")} />
				<p className="text-sm text-ink-muted">{t("onboarding.scan.running")}</p>
				<div className="grid gap-3 md:grid-cols-[1fr_1.2fr]">
					<Skeleton className="h-56 rounded-[20px]" />
					<Skeleton className="h-56 rounded-[20px]" />
				</div>
			</div>
		);
	}
	if (result.found === 0) {
		return (
			<div className="grid gap-5">
				<Title text={t("onboarding.scan.zeroTitle")} />
				<p className="text-base leading-7 text-ink-muted">
					{t("onboarding.scan.zeroBody", { keyword })}
				</p>
				<CaptionHelper keyword={keyword} />
				<PrimaryButton label={t("onboarding.continue")} onClick={onContinue} />
			</div>
		);
	}

	const max = Math.max(1, ...result.perDay);
	const posts = result.perMedia.filter((item) => item.found > 0).slice(0, 6);
	const number = new Intl.NumberFormat(locale);
	const dayName = (offset: number) =>
		new Intl.DateTimeFormat(locale, { weekday: "short" }).format(
			new Date(Date.now() - offset * 86_400_000),
		);

	return (
		<div className="grid gap-6">
			<Title text={t("onboarding.scan.title")} />
			<div className="grid items-start gap-4 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
				<section className="cv-card grid gap-4 p-5 sm:p-6">
					<DigitRoll
						className="text-[clamp(3.5rem,12vw,5.5rem)] leading-none font-[760] tracking-[-0.04em] text-ink"
						locale={locale}
						value={shown}
					/>
					<p className="text-lg leading-7 font-semibold text-ink">
						{t("onboarding.scan.found", {
							people: number.format(people),
							keyword,
						})}
					</p>
					<p className="text-sm text-ink-muted">
						{t("onboarding.scan.comments", {
							found: number.format(result.found),
							posts: number.format(posts.length),
						})}
					</p>
					<figure className="grid gap-1.5">
						<figcaption className="sr-only">
							{t("onboarding.scan.timeline")}
						</figcaption>
						<ol className="grid h-20 grid-cols-7 gap-1.5">
							{result.perDay.map((count, index) => {
								const daysAgo = result.perDay.length - 1 - index;
								const oldest = index === 0;
								return (
									<li
										aria-label={t("onboarding.scan.day", {
											n: number.format(count),
											day: dayName(daysAgo),
										})}
										className={cn(
											"relative flex flex-col justify-end overflow-hidden rounded-[8px] border",
											oldest
												? "border-held/60 bg-held/15"
												: "border-line bg-paper",
										)}
										// biome-ignore lint/suspicious/noArrayIndexKey: one cell per day, fixed order.
										key={index}
									>
										{oldest ? (
											<Clock
												aria-hidden
												className="absolute start-1.5 top-1.5 size-3.5 text-held-ink"
											/>
										) : null}
										<span
											className={cn(
												"block w-full",
												oldest ? "bg-held" : "bg-brand-fill",
											)}
											style={{
												height: count
													? `${Math.max(10, (count / max) * 100)}%`
													: 0,
											}}
										/>
									</li>
								);
							})}
						</ol>
						<div
							aria-hidden
							className="flex justify-between text-[11px] font-medium text-ink-muted"
						>
							<span>{t("onboarding.scan.weekAgo")}</span>
							<span>{t("onboarding.scan.today")}</span>
						</div>
					</figure>
				</section>
				{posts.length ? (
					<section
						aria-label={t("onboarding.scan.posts")}
						className="grid gap-2.5"
					>
						<h2 className="text-sm font-semibold text-ink-muted">
							{t("onboarding.scan.posts")}
						</h2>
						<ul className="grid gap-2.5">
							{posts.map((post, index) => (
								<li
									className="cv-card flex items-center gap-3 p-2.5 pe-3"
									key={post.id}
								>
									{post.thumbnailUrl ? (
										<img
											alt=""
											className="size-14 shrink-0 rounded-[12px] object-cover"
											height={56}
											loading="lazy"
											src={post.thumbnailUrl}
											width={56}
										/>
									) : (
										<span
											aria-hidden
											className="size-14 shrink-0 rounded-[12px]"
											style={{
												background: `linear-gradient(135deg, var(--accent-soft), var(--accent-fill) ${60 + index * 10}%)`,
											}}
										/>
									)}
									<p className="line-clamp-2 min-w-0 flex-1 text-sm leading-5 text-ink">
										{post.caption || t("onboarding.scan.post")}
									</p>
									<span className="cv-num grid h-7 min-w-9 place-items-center rounded-full bg-brand-fill px-2 text-sm font-bold text-on-accent">
										{number.format(post.found)}
									</span>
								</li>
							))}
						</ul>
					</section>
				) : null}
			</div>
			<div className="grid gap-3">
				<p className="text-sm font-medium text-ink">
					{t("onboarding.scan.fromNow")}
				</p>
				<PrimaryButton
					label={t("onboarding.scan.primary")}
					onClick={onContinue}
				/>
			</div>
		</div>
	);
}

function Title({ text }: { text: string }) {
	return (
		<h1 className="text-[clamp(1.9rem,5vw,2.5rem)] leading-[1.05] font-[760] tracking-[-0.035em] text-ink">
			{text}
		</h1>
	);
}
