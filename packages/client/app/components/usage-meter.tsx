import type { AccountPayload } from "@commentvia/api-client";
import { useTranslation } from "react-i18next";
import { usageShare } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Free plan's slim usage meter: "640 of 1,000 DMs this month" (spec §5.2). Hidden on unlimited plans. */
export function UsageMeter({
	usage,
	locale,
}: {
	usage: AccountPayload["usage"];
	locale: string;
}) {
	const { t } = useTranslation();
	const share = usageShare(usage.dmsSent, usage.dmsLimit);
	if (!share || usage.dmsLimit === null) return null;
	const number = new Intl.NumberFormat(locale);

	return (
		<div className="flex flex-col gap-2 border-t border-line pt-4">
			<div className="flex items-baseline justify-between gap-3 text-sm">
				<span className="cv-num text-ink">
					{t("home.usage.label", {
						used: number.format(usage.dmsSent),
						limit: number.format(usage.dmsLimit),
					})}
				</span>
				<span className="text-xs text-ink-muted">{t("home.usage.free")}</span>
			</div>
			<div
				aria-label={t("home.usage.aria")}
				aria-valuemax={usage.dmsLimit}
				aria-valuemin={0}
				aria-valuenow={usage.dmsSent}
				className="h-1.5 overflow-hidden rounded-full bg-line"
				role="progressbar"
			>
				<div
					className={cn(
						"h-full rounded-full transition-[width] duration-[var(--d-slow)] ease-[var(--ease-out)]",
						share.warn ? "bg-held" : "bg-brand-fill",
					)}
					style={{
						width: `${Math.max(share.share * 100, usage.dmsSent ? 1 : 0)}%`,
					}}
				/>
			</div>
		</div>
	);
}
