import { appErrorOf } from "@commentvia/api-client";
import { Check, CircleX, Sparkles, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { CheckoutReturn } from "@/components/checkout-return";
import { PlanToggle } from "@/components/plan-toggle";
import { getResolvedLanguage } from "@/i18n";
import {
	defaultPlan,
	gainsFor,
	headerLines,
	type PaidPlanId,
	planOptions,
} from "@/lib/plan-sheet";
import { useCheckout, usePlan, usePortal, useTally } from "@/lib/queries";
import { track } from "@/lib/telemetry";
import { tk } from "@/lib/tokens";
import { useUpgradeState } from "@/lib/upgrade";
import { cn } from "@/lib/utils";

/** Opens `url` in the tab opened synchronously on click (popup blockers allow that), else in this tab. */
const openIn = (tab: Window | null, url: string) => {
	if (tab) {
		tab.opener = null;
		tab.location.href = url;
	} else {
		window.location.href = url;
	}
};

/**
 * The plan and upgrade sheet (spec §5.7): bottom sheet on phones, centred 520 px dialog from 768 px; Radix Dialog
 * (focus trap, Esc, focus returns). Numbers are the user's own (tally 7d, zero lines omitted); prices and founding
 * seats come from `plan.get`. Checkout opens in a new tab and comes back to `/plan?checkout=done`.
 */
export function UpgradeSheet() {
	const context = useUpgradeState();
	const { t } = useTranslation();
	const open = Boolean(context?.state.open);
	const returning = Boolean(context?.state.returning);
	const moment = context?.state.moment ?? "plan";

	useEffect(() => {
		if (open && !returning) track("upgrade_viewed", { moment });
	}, [open, returning, moment]);

	if (!context) return null;
	return (
		<Dialog.Root
			onOpenChange={(next) => (next ? null : context.close())}
			open={open}
		>
			<Dialog.Portal>
				<Dialog.Overlay className="fixed inset-0 z-50 bg-[rgb(20_18_24/0.42)] dark:bg-black/70 data-[state=open]:animate-[cv-fade_var(--d-base)_var(--ease-out)]" />
				<Dialog.Content
					aria-describedby={undefined}
					onOpenAutoFocus={(event) => {
						// Focus the sheet itself, not the close button (no focus ring flash on open).
						event.preventDefault();
						(event.currentTarget as HTMLElement | null)?.focus();
					}}
					tabIndex={-1}
					className={cn(
						"fixed inset-x-0 bottom-0 z-50 max-h-[92dvh] overflow-y-auto rounded-t-[28px] border border-line bg-raised px-5 pt-3 pb-0 text-ink shadow-[0_-18px_40px_-18px_rgb(20_18_24/0.3)] outline-none",
						"data-[state=open]:animate-[cv-sheet-up_var(--d-slow)_var(--ease-out)]",
						"md:inset-x-auto md:start-1/2 md:top-1/2 md:bottom-auto md:w-[520px] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-[28px] md:px-7 md:pt-6 md:pb-0 md:data-[state=open]:animate-[cv-pop_var(--d-base)_var(--ease-out)] rtl:md:translate-x-1/2",
					)}
				>
					<div
						aria-hidden
						className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line md:hidden"
					/>
					<Dialog.Close
						aria-label={t("upgradeSheet.close")}
						className={cn(
							"absolute end-3 top-3 grid size-11 place-items-center rounded-full text-ink-muted hover:text-ink",
							tk.focus,
						)}
					>
						<X aria-hidden className="size-5" />
					</Dialog.Close>
					{returning ? (
						<>
							<Dialog.Title className="sr-only">
								{t("upgradeSheet.title")}
							</Dialog.Title>
							<CheckoutReturn onDone={context.close} />
						</>
					) : (
						<SheetBody />
					)}
				</Dialog.Content>
			</Dialog.Portal>
		</Dialog.Root>
	);
}

function SheetBody() {
	const { t } = useTranslation();
	const locale = getResolvedLanguage();
	const context = useUpgradeState();
	const moment = context?.state.moment ?? "plan";
	const plan = usePlan();
	const tally = useTally("7d", false);
	const checkout = useCheckout();
	const portal = usePortal();
	const options = useMemo(
		() => (plan.data ? planOptions(plan.data) : []),
		[plan.data],
	);
	const [selected, setSelected] = useState<PaidPlanId | null>(null);
	const choice = selected ?? defaultPlan(options);
	const number = new Intl.NumberFormat(locale);
	const held = tally.data?.counts.held ?? 0;
	const lines = headerLines(tally.data?.counts);
	const subscribed =
		plan.data?.entitlements.tier === "pro" &&
		plan.data.entitlements.reason === "subscription";

	const startCheckout = () => {
		if (!choice) return;
		track("checkout_started", { plan: choice });
		const tab = window.open("", "_blank");
		checkout.mutate(choice, {
			onSuccess: ({ url }) => openIn(tab, url),
			onError: () => tab?.close(),
		});
	};
	const manage = () => {
		const tab = window.open("", "_blank");
		portal.mutate(undefined, {
			onSuccess: ({ url }) => openIn(tab, url),
			onError: () => tab?.close(),
		});
	};

	const code = checkout.isError ? appErrorOf(checkout.error)?.code : undefined;
	const errorText = !checkout.isError
		? null
		: code === "billing_unavailable" ||
				code === "founding_sold_out" ||
				code === "already_subscribed"
			? t(`upgradeSheet.error.${code}`)
			: t("upgradeSheet.error.generic");
	const showManage = subscribed || code === "already_subscribed";

	return (
		<div className="grid gap-5">
			<header className="grid gap-1.5 pe-10">
				<span
					className={cn(
						"inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
						tk.accentSoft,
						tk.accentText,
					)}
				>
					<Sparkles aria-hidden className="size-3.5" />
					{t("shell.plan.pro")}
				</span>
				<Dialog.Title className="text-[1.6rem] leading-tight font-[720] tracking-[-0.03em]">
					{t("upgradeSheet.title")}
				</Dialog.Title>
				<p className="text-sm text-ink-muted">{t("upgradeSheet.subtitle")}</p>
			</header>

			{lines.length ? (
				<section
					aria-label={t("upgradeSheet.last7")}
					className="grid gap-1 rounded-[16px] border border-line bg-paper px-4 py-3"
				>
					<p className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
						{t("upgradeSheet.last7")}
					</p>
					<ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
						{lines.map((line) => (
							<li
								className={cn(
									"cv-num font-medium",
									line.key === "held" ? "text-held-ink" : "text-ink",
								)}
								key={line.key}
							>
								{t(`upgradeSheet.line.${line.key}`, {
									n: number.format(line.n),
								})}
							</li>
						))}
					</ul>
				</section>
			) : null}

			{subscribed ? (
				<p className="text-sm font-medium text-ok-ink">
					{t("upgradeSheet.current")}
				</p>
			) : (
				<PlanToggle
					foundingSeats={plan.data?.foundingSeats.seatsLeft ?? 0}
					loading={plan.isPending}
					locale={locale}
					onSelect={(id) => {
						setSelected(id);
						checkout.reset();
					}}
					options={options}
					selected={choice}
				/>
			)}

			<section className="grid gap-2">
				<h3 className="text-sm font-semibold text-ink">
					{t("upgradeSheet.gainsTitle")}
				</h3>
				<ul className="grid gap-1.5">
					{gainsFor(moment, held).map((gain, index) => (
						<li
							className={cn(
								"flex items-start gap-2.5 text-sm leading-6",
								index === 0 ? "font-semibold text-ink" : "text-ink",
							)}
							key={gain}
						>
							<span
								className={cn(
									"mt-0.5 grid size-5 shrink-0 place-items-center rounded-full",
									index === 0 ? tk.accentFill : "bg-ok/15 text-ok-ink",
								)}
							>
								<Check aria-hidden className="size-3.5" strokeWidth={2.5} />
							</span>
							{t(`upgradeSheet.gain.${gain}`, { n: number.format(held) })}
						</li>
					))}
				</ul>
			</section>

			<div className="sticky bottom-0 -mx-5 grid gap-2 border-t border-line bg-raised px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] md:-mx-7 md:px-7 md:pb-6">
				{errorText ? (
					<p
						className={cn(
							"flex items-start gap-2 rounded-xl px-3 py-2.5 text-sm leading-5",
							code === "already_subscribed"
								? "bg-paper text-ink"
								: "bg-fail-ink/8 text-fail-ink",
						)}
						role="alert"
					>
						<CircleX aria-hidden className="mt-0.5 size-4 shrink-0" />
						{errorText}
					</p>
				) : null}
				{portal.isError ? (
					<p
						className="flex items-start gap-2 rounded-xl bg-fail-ink/8 px-3 py-2.5 text-sm text-fail-ink"
						role="alert"
					>
						<CircleX aria-hidden className="mt-0.5 size-4 shrink-0" />
						{t("upgradeSheet.error.portal")}
					</p>
				) : null}
				{showManage ? (
					<button
						className={cn(
							"inline-flex h-12 items-center justify-center rounded-[12px] px-5 text-sm font-semibold disabled:opacity-50",
							tk.accentFill,
							tk.focus,
						)}
						disabled={portal.isPending}
						onClick={manage}
						type="button"
					>
						{t("upgradeSheet.manageBilling")}
					</button>
				) : (
					<button
						className={cn(
							"inline-flex h-12 items-center justify-center rounded-[12px] px-5 text-[15px] font-semibold disabled:opacity-50",
							tk.accentFill,
							tk.focus,
						)}
						disabled={
							!choice || checkout.isPending || code === "billing_unavailable"
						}
						onClick={startCheckout}
						type="button"
					>
						{checkout.isPending
							? t("upgradeSheet.opening")
							: t("upgradeSheet.cta")}
					</button>
				)}
				{showManage ? null : (
					<p className="text-center text-xs text-ink-muted">
						{t("upgradeSheet.newTab")}
					</p>
				)}
			</div>
		</div>
	);
}
