import { getDefaultWebsiteBaseUrl } from "@commentvia/util";
import { Sparkles, X } from "lucide-react";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { track } from "@/lib/telemetry";
import { tk } from "@/lib/tokens";
import { cn } from "@/lib/utils";

/** Small "Pro" label next to a Pro-only control (pricing.md §3 moment 4: visible, labelled). */
export function ProBadge({ className }: { className?: string }) {
	const { t } = useTranslation();
	return (
		<span
			className={cn(
				"inline-flex h-5 items-center gap-1 rounded-full px-2 text-[11px] font-semibold uppercase tracking-wide",
				tk.accentSoft,
				tk.accentText,
				className,
			)}
		>
			<Sparkles aria-hidden className="size-3" />
			{t("pro.badge")}
		</span>
	);
}

export type UpgradeMoment = "inbox_assist" | "next_post" | "rule_limit";

/**
 * Inline upgrade prompt shown instead of toggling a Pro control on a Free plan. Placeholder until the upgrade sheet
 * (T7-G3, design-spec §5.7) exists: it explains what the viewer gets and links to the plans.
 */
export function UpgradePrompt({
	moment,
	onClose,
	className,
}: {
	moment: UpgradeMoment;
	onClose?: () => void;
	className?: string;
}) {
	const { t } = useTranslation();

	useEffect(() => {
		track("upgrade_viewed", { moment });
	}, [moment]);

	return (
		<div
			className={cn(
				"relative grid gap-2 rounded-[16px] border p-4 pe-10",
				tk.line,
				tk.accentSoft,
				className,
			)}
			role="status"
		>
			<p
				className={cn("flex items-center gap-2 text-sm font-semibold", tk.ink)}
			>
				<Sparkles aria-hidden className={cn("size-4", tk.accentText)} />
				{t(`pro.${moment}.title`)}
			</p>
			<p className={cn("text-sm leading-6", tk.ink)}>
				{t(`pro.${moment}.body`)}
			</p>
			<a
				className={cn(
					"inline-flex h-11 w-fit items-center rounded-[12px] px-4 text-sm font-semibold",
					tk.accentFill,
					tk.focus,
				)}
				href={`${getDefaultWebsiteBaseUrl()}/#pricing`}
				rel="noreferrer"
				target="_blank"
			>
				{t("pro.seePlans")}
			</a>
			{onClose ? (
				<button
					aria-label={t("pro.close")}
					className={cn(
						"absolute end-2 top-2 grid size-9 place-items-center rounded-full",
						tk.muted,
						tk.focus,
					)}
					onClick={onClose}
					type="button"
				>
					<X className="size-4" />
				</button>
			) : null}
		</div>
	);
}
