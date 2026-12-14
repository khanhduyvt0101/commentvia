import type { TallyPayload } from "@commentvia/api-client";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { sparklinePoints } from "@/lib/format";
import { cn } from "@/lib/utils";

function Sparkline({ values }: { values: number[] }) {
	const points = sparklinePoints(values, 64, 24);
	return (
		<svg aria-hidden className="h-6 w-16 overflow-visible" viewBox="0 0 64 24">
			<polyline
				fill="none"
				points={points}
				stroke="currentColor"
				strokeLinecap="round"
				strokeLinejoin="round"
				strokeWidth={1.75}
			/>
		</svg>
	);
}

/** Home's row of rules with a 7-day sparkline (matched per day, from `tally.get`) and the live status. */
export function RuleChips({
	rules,
	locale,
}: {
	rules: TallyPayload["rules"];
	locale: string;
}) {
	const { t } = useTranslation();
	const number = new Intl.NumberFormat(locale);
	// Live rules first, then the rest.
	const sorted = [...rules].sort((a, b) => Number(b.live) - Number(a.live));

	return (
		<ul
			aria-label={t("home.rules.title")}
			className="cv-scroll-x -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0"
		>
			{sorted.map((rule) => {
				const week = rule.sparkline.reduce((sum, value) => sum + value, 0);
				return (
					<li className="shrink-0" key={rule.id}>
						<Link
							className="cv-card flex w-56 flex-col gap-2 p-3.5 transition-transform duration-[var(--d-fast)] hover:-translate-y-0.5"
							to={`/rules/${rule.id}`}
							viewTransition
						>
							<span className="flex items-center gap-2">
								<span
									aria-hidden
									className={cn(
										"size-2 shrink-0 rounded-full",
										rule.live ? "cv-pulse bg-ok" : "bg-queued",
									)}
								/>
								<span className="truncate text-sm font-semibold text-ink">
									{rule.name}
								</span>
							</span>
							<span className="flex items-end justify-between gap-2">
								<span className="flex flex-col">
									<span className="cv-num text-lg leading-tight font-semibold text-ink">
										{number.format(week)}
									</span>
									<span className="text-xs text-ink-muted">
										{rule.live ? t("home.rules.week") : t("home.rules.paused")}
									</span>
								</span>
								<span className={rule.live ? "text-brand" : "text-ink-muted"}>
									<Sparkline values={rule.sparkline} />
								</span>
							</span>
						</Link>
					</li>
				);
			})}
		</ul>
	);
}
