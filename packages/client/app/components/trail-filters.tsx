import type { Rule } from "@commentvia/api-client";
import { Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { dynKey } from "@/lib/i18n-keys";
import { cn } from "@/lib/utils";

export const STATUS_FILTERS = [
	"all",
	"sent",
	"opened",
	"queued",
	"held",
	"failed",
	"skipped",
	"expired",
] as const;
export type StatusFilter = (typeof STATUS_FILTERS)[number];

/** Trail filters (spec §5.3): status chips, rule select, handle search. State lives in the URL. */
export function TrailFilters({
	status,
	onStatus,
	ruleId,
	onRule,
	handle,
	onHandle,
	rules,
}: {
	status: StatusFilter;
	onStatus: (value: StatusFilter) => void;
	ruleId: string;
	onRule: (value: string) => void;
	handle: string;
	onHandle: (value: string) => void;
	rules: Rule[] | undefined;
}) {
	const { t } = useTranslation();

	return (
		<div className="flex flex-col gap-3">
			<div
				aria-label={t("trail.filters.status")}
				className="cv-scroll-x -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0"
				role="radiogroup"
			>
				{STATUS_FILTERS.map((value) => (
					<button
						aria-checked={status === value}
						className={cn(
							"h-9 shrink-0 rounded-full px-3.5 text-sm font-medium ring-1 ring-line transition-colors duration-[var(--d-fast)]",
							status === value
								? "bg-ink text-paper ring-ink"
								: "bg-raised text-ink-muted hover:text-ink",
						)}
						key={value}
						onClick={() => onStatus(value)}
						role="radio"
						type="button"
					>
						{value === "all"
							? t("trail.filters.all")
							: t(dynKey(`statusLabel.${value}`))}
					</button>
				))}
			</div>
			<div className="grid grid-cols-[minmax(0,1fr)_8.25rem] gap-2 sm:flex sm:flex-row">
				<label className="relative min-w-0 flex-1">
					<span className="sr-only">{t("trail.filters.search")}</span>
					<Search
						aria-hidden
						className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted"
					/>
					<input
						className="h-11 w-full rounded-xl border border-line bg-raised ps-9 pe-3 text-sm text-ink placeholder:text-ink-muted"
						onChange={(event) => onHandle(event.target.value)}
						placeholder={t("trail.filters.searchPlaceholder")}
						type="search"
						value={handle}
					/>
				</label>
				<label className="min-w-0 sm:w-64">
					<span className="sr-only">{t("trail.filters.rule")}</span>
					<select
						className="h-11 w-full truncate rounded-xl border border-line bg-raised px-3 text-sm text-ink"
						onChange={(event) => onRule(event.target.value)}
						value={ruleId}
					>
						<option value="">{t("trail.filters.allRules")}</option>
						{rules?.map((rule) => (
							<option key={rule.id} value={rule.id}>
								{rule.name}
							</option>
						))}
					</select>
				</label>
			</div>
		</div>
	);
}
