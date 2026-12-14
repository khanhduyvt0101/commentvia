import { useTranslation } from "react-i18next";
import { Skeleton } from "@/components/ui/skeleton";
import { getResolvedLanguage } from "@/i18n";
import { usePlan } from "@/lib/queries";
import { cn } from "@/lib/utils";

export const meta = () => [{ title: "Plan · CommentVia" }];

/**
 * Plan view (`/plan`), placeholder until the upgrade sheet (T7-G3): the user's plan and the plans with their real
 * prices from `plan.get`. Checkout arrives with billing.
 */
export default function PlanRoute() {
	const { t } = useTranslation();
	const locale = getResolvedLanguage();
	const plan = usePlan();
	const data = plan.data;
	const money = (cents: number) =>
		new Intl.NumberFormat(locale, {
			style: "currency",
			currency: "USD",
			maximumFractionDigits: cents % 100 ? 2 : 0,
		}).format(cents / 100);

	return (
		<>
			<h1 className="text-[clamp(1.6rem,4vw,2.1rem)] leading-tight font-[680] tracking-[-0.025em] text-ink">
				{t("plan.title")}
			</h1>
			{!data ? (
				<Skeleton className="h-40 w-full rounded-[20px]" />
			) : (
				<>
					<p className="text-sm text-ink-muted">
						{data.entitlements.tier === "pro"
							? data.entitlements.reason === "trial"
								? t("shell.plan.trial", {
										days: data.entitlements.trialDaysLeft,
									})
								: t("shell.plan.pro")
							: t("plan.onFree")}
					</p>
					<ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
						{data.plans
							.filter(
								(item) =>
									item.tier === "pro" &&
									(!item.founding || data.foundingSeats.seatsLeft > 0),
							)
							.map((item) => (
								<li
									className={cn(
										"cv-card flex flex-col gap-1 p-5",
										item.founding && "ring-1 ring-brand/40",
									)}
									key={item.id}
								>
									<span className="text-sm font-semibold text-ink">
										{item.name}
									</span>
									<span className="cv-num text-2xl font-[760] tracking-[-0.03em] text-ink">
										{money(item.priceCents)}
										<span className="text-sm font-medium text-ink-muted">
											{" / "}
											{item.interval === "year"
												? t("plan.year")
												: t("plan.month")}
										</span>
									</span>
									{item.founding ? (
										<span className="text-xs text-ink-muted">
											{t("plan.seatsLeft", { n: data.foundingSeats.seatsLeft })}
										</span>
									) : null}
								</li>
							))}
					</ul>
					<p className="text-sm text-ink-muted">{t("plan.checkoutSoon")}</p>
				</>
			)}
		</>
	);
}
