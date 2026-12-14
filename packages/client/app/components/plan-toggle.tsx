import { useTranslation } from "react-i18next";
import { PriceRoll } from "@/components/price-roll";
import { Skeleton } from "@/components/ui/skeleton";
import {
	formatPrice,
	monthlyEquivalentCents,
	yearlySavingPercent,
	type PaidPlanId,
	type PlanOption,
} from "@/lib/plan-sheet";
import { tk } from "@/lib/tokens";
import { cn } from "@/lib/utils";

const labelKey = (option: PlanOption) =>
	option.founding
		? "upgradeSheet.plan.founding"
		: option.interval === "year"
			? "upgradeSheet.plan.yearly"
			: "upgradeSheet.plan.monthly";

/** Monthly / Yearly / Founding segmented toggle with the selected price rolling in (spec §5.7). */
export function PlanToggle({
	options,
	selected,
	onSelect,
	locale,
	foundingSeats,
	loading,
}: {
	options: PlanOption[];
	selected: PaidPlanId | null;
	onSelect: (id: PaidPlanId) => void;
	locale: string;
	foundingSeats: number;
	loading: boolean;
}) {
	const { t } = useTranslation();
	if (loading) return <Skeleton className="h-32 w-full rounded-[16px]" />;
	const current = options.find((option) => option.id === selected);
	const monthly = options.find((option) => option.interval === "month");
	let note = "";
	if (current?.founding) {
		note =
			foundingSeats > 0
				? t("upgradeSheet.foundingNote", {
						n: new Intl.NumberFormat(locale).format(foundingSeats),
					})
				: t("upgradeSheet.foundingKept");
	} else if (current?.interval === "year") {
		note = t("upgradeSheet.yearlyNote", {
			price: formatPrice(monthlyEquivalentCents(current), locale),
			n: yearlySavingPercent(current, monthly?.priceCents),
		});
	}

	return (
		<section className="grid gap-3">
			<div
				aria-label={t("upgradeSheet.plan.label")}
				className="grid auto-cols-fr grid-flow-col gap-1 rounded-[14px] border border-line bg-paper p-1"
				role="radiogroup"
			>
				{options.map((option) => {
					const active = option.id === selected;
					return (
						<button
							aria-checked={active}
							className={cn(
								"h-11 rounded-[10px] px-2 text-sm font-semibold transition-colors duration-[var(--d-fast)]",
								active
									? "bg-raised text-ink shadow-[0_1px_2px_rgb(20_18_24/0.12)] ring-1 ring-line dark:bg-line"
									: "text-ink-muted hover:text-ink",
								tk.focus,
							)}
							key={option.id}
							onClick={() => onSelect(option.id)}
							role="radio"
							type="button"
						>
							{t(labelKey(option))}
						</button>
					);
				})}
			</div>
			{current ? (
				<div className="grid gap-0.5">
					<p className="flex items-baseline gap-1.5">
						<PriceRoll
							className="text-[2.6rem] leading-none font-[760] tracking-[-0.035em] text-ink"
							text={formatPrice(current.priceCents, locale)}
						/>
						<span className="text-sm font-medium text-ink-muted">
							{current.interval === "year"
								? t("upgradeSheet.per.year")
								: t("upgradeSheet.per.month")}
						</span>
					</p>
					{note ? (
						<p
							className={cn(
								"text-[13px] font-medium",
								current.founding ? tk.accentText : "text-ok-ink",
							)}
						>
							{note}
						</p>
					) : null}
				</div>
			) : null}
		</section>
	);
}
