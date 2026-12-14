import { Sparkles, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { tk } from "@/lib/tokens";
import { useUpgrade } from "@/lib/upgrade";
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
 * Inline note shown instead of toggling a Pro control on a Free plan: it explains what the viewer gets and opens the
 * upgrade sheet (design-spec §5.7) in place.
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
	const openUpgrade = useUpgrade();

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
			<button
				className={cn(
					"inline-flex h-11 w-fit items-center rounded-[12px] px-4 text-sm font-semibold",
					tk.accentFill,
					tk.focus,
				)}
				onClick={() => openUpgrade(moment)}
				type="button"
			>
				{t("pro.seePlans")}
			</button>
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
