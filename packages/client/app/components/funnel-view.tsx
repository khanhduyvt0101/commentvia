import type { Rule, TallyPayload } from "@commentvia/api-client";
import { useTranslation } from "react-i18next";
import { Skeleton } from "@/components/ui/skeleton";
import type { TallyRange } from "@/lib/format";
import { dynKey } from "@/lib/i18n-keys";
import { cn } from "@/lib/utils";

function Bar({
	label,
	value,
	max,
	format,
	tone,
}: {
	label: string;
	value: number;
	max: number;
	format: (value: number) => string;
	tone: string;
}) {
	const width = max > 0 ? Math.max((value / max) * 100, value > 0 ? 2 : 0) : 0;
	return (
		<div className="grid grid-cols-[7.5rem_1fr_auto] items-center gap-3 text-sm sm:grid-cols-[10rem_1fr_auto]">
			<span className="truncate text-ink-muted">{label}</span>
			<span className="h-3 overflow-hidden rounded-full bg-line/60">
				<span
					className={cn(
						"block h-full rounded-full transition-[width] duration-[var(--d-slow)] ease-[var(--ease-out)]",
						tone,
					)}
					style={{ width: `${width}%` }}
				/>
			</span>
			<span className="cv-num min-w-10 text-end font-semibold text-ink">
				{format(value)}
			</span>
		</div>
	);
}

/**
 * Funnel view (`/trail?view=funnel`, spec §5.3): comments matched -> DMs sent -> opened for the chosen range (from
 * `tally.get`), then per rule DMs sent -> link taps (lifetime counters from `rule.list`; Pro, omitted when `rules` is
 * undefined). Only real numbers.
 */
export function FunnelView({
	tally,
	rules,
	range,
	onRange,
	locale,
}: {
	tally: TallyPayload | undefined;
	/** Per-rule bars (Pro); undefined hides the section. */
	rules: Rule[] | undefined;
	range: TallyRange;
	onRange: (range: TallyRange) => void;
	locale: string;
}) {
	const { t } = useTranslation();
	const number = new Intl.NumberFormat(locale);
	const format = (value: number) => number.format(value);
	const counts = tally?.counts;
	const delivered = counts ? counts.sent + counts.opened : 0;
	const ruleMax = Math.max(1, ...(rules ?? []).map((rule) => rule.sent));

	return (
		<div className="flex flex-col gap-4">
			<section className="cv-card flex flex-col gap-4 p-5">
				<div className="flex flex-wrap items-center justify-between gap-3">
					<h2 className="text-base font-semibold text-ink">
						{t("trail.funnel.title")}
					</h2>
					<div
						className="inline-flex rounded-full bg-paper p-1 ring-1 ring-line"
						role="radiogroup"
						aria-label={t("home.tally.rangeLabel")}
					>
						{(["today", "7d", "30d"] as TallyRange[]).map((value) => (
							<button
								aria-checked={range === value}
								className={cn(
									"h-9 rounded-full px-3 text-sm font-medium text-ink-muted",
									range === value &&
										"bg-raised text-ink shadow-sm ring-1 ring-line",
								)}
								key={value}
								onClick={() => onRange(value)}
								role="radio"
								type="button"
							>
								{t(dynKey(`home.tally.range.${value}`))}
							</button>
						))}
					</div>
				</div>
				{counts ? (
					<div className="flex flex-col gap-3">
						<Bar
							format={format}
							label={t("trail.funnel.matched")}
							max={counts.matched}
							tone="bg-brand-fill"
							value={counts.matched}
						/>
						<Bar
							format={format}
							label={t("trail.funnel.sent")}
							max={counts.matched}
							tone="bg-ok"
							value={delivered}
						/>
						<Bar
							format={format}
							label={t("trail.funnel.opened")}
							max={counts.matched}
							tone="bg-ok-ink"
							value={counts.opened}
						/>
						{counts.matched === 0 ? (
							<p className="text-sm text-ink-muted">
								{t(dynKey(`home.tally.zero.${range}`))}
							</p>
						) : null}
					</div>
				) : (
					<div className="flex flex-col gap-3">
						<Skeleton className="h-3 w-full" />
						<Skeleton className="h-3 w-4/5" />
						<Skeleton className="h-3 w-3/5" />
					</div>
				)}
			</section>
			{rules ? (
				<section className="cv-card flex flex-col gap-4 p-5">
					<div className="flex flex-col gap-0.5">
						<h2 className="text-base font-semibold text-ink">
							{t("trail.funnel.perRule")}
						</h2>
						<p className="text-sm text-ink-muted">
							{t("trail.funnel.perRuleNote")}
						</p>
					</div>
					{rules?.length ? (
						<ul className="flex flex-col gap-5">
							{rules.map((rule) => (
								<li className="flex flex-col gap-2" key={rule.id}>
									<span className="text-sm font-semibold text-ink">
										{rule.name}
									</span>
									<Bar
										format={format}
										label={t("trail.funnel.sent")}
										max={ruleMax}
										tone="bg-ok"
										value={rule.sent}
									/>
									<Bar
										format={format}
										label={t("trail.funnel.taps")}
										max={ruleMax}
										tone="bg-brand-fill"
										value={rule.clicks}
									/>
								</li>
							))}
						</ul>
					) : (
						<p className="text-sm text-ink-muted">{t("empty.home.title")}</p>
					)}
				</section>
			) : null}
		</div>
	);
}
