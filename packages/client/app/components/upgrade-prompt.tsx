import { Sparkles } from "lucide-react";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { track } from "@/lib/telemetry";
import { cn } from "@/lib/utils";

export type UpgradeMoment =
	| "rule_limit"
	| "trail"
	| "held"
	| "plan"
	| "next_post"
	| "inbox_assist"
	| "scan";

/**
 * Inline upgrade card shown in place of an error at a paywall moment (spec §5.4, §5.7). Placeholder for the real
 * upgrade sheet (T7-G3): it links to `/plan`. Sends `upgrade_viewed` once per mount.
 */
export function UpgradePrompt({
	moment,
	title,
	body,
	className,
	onDismiss,
}: {
	moment: UpgradeMoment;
	title: string;
	body: string;
	className?: string;
	onDismiss?: () => void;
}) {
	const { t } = useTranslation();

	useEffect(() => {
		track("upgrade_viewed", { moment });
	}, [moment]);

	return (
		<div
			className={cn(
				"flex flex-col gap-3 rounded-[20px] border border-brand/30 bg-brand-soft/50 p-4 sm:flex-row sm:items-center",
				className,
			)}
			role="status"
		>
			<span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-fill text-on-accent">
				<Sparkles aria-hidden className="size-5" />
			</span>
			<div className="flex min-w-0 flex-1 flex-col gap-0.5">
				<p className="text-sm font-semibold text-ink">{title}</p>
				<p className="text-sm text-ink-muted">{body}</p>
			</div>
			<div className="flex shrink-0 gap-2">
				{onDismiss ? (
					<button
						className="h-11 rounded-xl px-3 text-sm font-medium text-ink-muted hover:text-ink"
						onClick={onDismiss}
						type="button"
					>
						{t("upgrade.notNow")}
					</button>
				) : null}
				<Link
					className="inline-flex h-11 items-center rounded-xl bg-brand-fill px-4 text-sm font-semibold text-on-accent"
					to={`/plan?moment=${moment}`}
					viewTransition
				>
					{t("upgrade.seePro")}
				</Link>
			</div>
		</div>
	);
}
