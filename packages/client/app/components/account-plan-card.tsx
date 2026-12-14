import { appErrorOf } from "@commentvia/api-client";
import { orpc } from "@commentvia/api-client/orpc";
import { useMutation } from "@tanstack/react-query";
import { Check, CreditCard, Minus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ProBadge } from "@/components/pro-badge";
import { useAccount, usePlan } from "@/lib/queries";
import { tk } from "@/lib/tokens";
import { cn } from "@/lib/utils";

const card = cn("grid gap-4 p-4 sm:p-6", tk.card);
const h2 = cn("text-base font-semibold tracking-[-0.01em]", tk.ink);

/** "Manage billing" (T5 `billing.portal`): opens the billing portal when a purchase exists, else says why not. */
function BillingRow() {
	const { t, i18n } = useTranslation();
	const plan = usePlan();
	const portal = useMutation({
		mutationFn: () => orpc.billing.portal(),
		onSuccess: ({ url }) => window.location.assign(url),
	});
	const billing = plan.data?.billing;
	const date = (iso: string) =>
		new Intl.DateTimeFormat(i18n.language, { dateStyle: "medium" }).format(
			new Date(iso),
		);
	let note: string = t("accountPage.plan.billingNone");
	if (billing?.currentPeriodEnd) {
		note = billing.cancelAtPeriodEnd
			? t("accountPage.plan.endsOn", { date: date(billing.currentPeriodEnd) })
			: t("accountPage.plan.renews", { date: date(billing.currentPeriodEnd) });
	}
	const error = portal.isError
		? appErrorOf(portal.error)?.code === "billing_unavailable"
			? t("accountPage.plan.billingUnavailable")
			: t("accountPage.plan.billingFailed")
		: null;

	return (
		<div className={cn("grid gap-2 border-t pt-4", tk.line)}>
			<button
				aria-describedby="billing-note"
				className={cn(
					"inline-flex h-11 w-fit items-center gap-2 rounded-[12px] border px-4 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60",
					tk.line,
					tk.ink,
					tk.focus,
				)}
				disabled={!billing?.canManage || portal.isPending}
				onClick={() => portal.mutate()}
				type="button"
			>
				<CreditCard aria-hidden className="size-4" />
				{t("accountPage.plan.manageBilling")}
			</button>
			<p className={cn("text-[13px]", tk.muted)} id="billing-note">
				{note}
			</p>
			{error ? (
				<p className={cn("text-[13px]", tk.failInk)} role="alert">
					{error}
				</p>
			) : null}
		</div>
	);
}

/** Plan card of the Account screen (§5.6): what the user's plan includes, from `account.get` entitlements only. */
export function PlanCard() {
	const { t, i18n } = useTranslation();
	const account = useAccount();
	const format = (n: number) => new Intl.NumberFormat(i18n.language).format(n);

	if (account.isPending) {
		return (
			<section
				className={cn(card, "h-64 animate-pulse motion-reduce:animate-none")}
			/>
		);
	}
	if (account.isError) {
		return (
			<section className={card} role="alert">
				<p className={cn("text-sm", tk.failInk)}>
					{t("accountPage.loadError")}
				</p>
			</section>
		);
	}
	const { entitlements, usage } = account.data;
	const { limits } = entitlements;
	const pro = entitlements.tier === "pro";
	const reason =
		entitlements.reason === "trial"
			? t("accountPage.plan.reason.trial", {
					count: entitlements.trialDaysLeft,
				})
			: t(
					`accountPage.plan.reason.${entitlements.reason}` as "accountPage.plan.reason.free",
				);
	const unlimited = t("accountPage.plan.unlimited");
	const rows: { label: string; value: string | boolean }[] = [
		{
			label: t("accountPage.plan.liveRules"),
			value: limits.liveRules === null ? unlimited : format(limits.liveRules),
		},
		{
			label: t("accountPage.plan.dms"),
			value:
				limits.dmsPerMonth === null ? unlimited : format(limits.dmsPerMonth),
		},
		{
			label: t("accountPage.plan.trail"),
			value: t("accountPage.plan.days", { count: limits.trailDays }),
		},
		{
			label: t("accountPage.plan.variants"),
			value: format(limits.replyVariants),
		},
		{ label: t("accountPage.plan.nextPost"), value: limits.nextPostRules },
		{ label: t("accountPage.plan.inboxAssist"), value: limits.inboxAssist },
		{ label: t("accountPage.plan.rewind"), value: limits.rewind },
		{ label: t("accountPage.plan.export"), value: limits.funnelExport },
		{ label: t("accountPage.plan.noBranding"), value: !limits.brandingLine },
	];

	return (
		<section aria-labelledby="plan-title" className={card}>
			<div className="flex flex-wrap items-start justify-between gap-3">
				<div className="grid gap-1">
					<h2 className={cn(h2, "flex items-center gap-2")} id="plan-title">
						{pro ? t("accountPage.plan.pro") : t("accountPage.plan.free")}
						{pro ? <ProBadge /> : null}
					</h2>
					<p className={cn("text-sm", tk.muted)}>{reason}</p>
				</div>
				<p className={cn("text-sm tabular-nums", tk.muted)}>
					{usage.dmsLimit === null
						? t("accountPage.plan.usageUnlimited", {
								sent: format(usage.dmsSent),
							})
						: t("accountPage.plan.usage", {
								sent: format(usage.dmsSent),
								limit: format(usage.dmsLimit),
							})}
				</p>
			</div>
			<ul className={cn("grid gap-x-6 border-t pt-3 sm:grid-cols-2", tk.line)}>
				{rows.map((row) => (
					<li
						className="flex min-h-10 items-center justify-between gap-3 text-sm"
						key={row.label}
					>
						<span className={tk.muted}>{row.label}</span>
						{typeof row.value === "string" ? (
							<span className={cn("font-medium tabular-nums", tk.ink)}>
								{row.value}
							</span>
						) : row.value ? (
							<span
								className={cn(
									"inline-flex items-center gap-1 font-medium",
									tk.okInk,
								)}
							>
								<Check aria-hidden className="size-4" />
								{t("accountPage.plan.included")}
							</span>
						) : (
							<span className={cn("inline-flex items-center gap-1", tk.muted)}>
								<Minus aria-hidden className="size-4" />
								{t("accountPage.plan.notIncluded")}
							</span>
						)}
					</li>
				))}
			</ul>
			<BillingRow />
		</section>
	);
}
