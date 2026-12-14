import { CircleX, Hourglass, Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { usageShare } from "@/lib/format";
import { useAccount, useTally } from "@/lib/queries";
import { cn } from "@/lib/utils";

type Banner = {
	key: string;
	tone: "fail" | "held" | "accent";
	text: string;
	action: string;
	to: string;
};

/**
 * The shell's banner slot (spec §4): one banner at a time, by priority: disconnected > held comments > trial ending >
 * 80% of free DMs. Every count comes from the API.
 */
export function BannerSlot() {
	const { t, i18n } = useTranslation();
	const account = useAccount();
	const tally = useTally("7d", false);
	const number = new Intl.NumberFormat(i18n.resolvedLanguage);
	const data = account.data;
	if (!data) return null;

	const banners: Banner[] = [];
	const broken = data.accounts.find((item) => item.status !== "connected");
	if (broken) {
		banners.push({
			key: "disconnected",
			tone: "fail",
			text: t("banner.disconnected", { handle: broken.username }),
			action: t("banner.reconnect"),
			to: "/connections",
		});
	}
	const held = tally.data?.counts.held ?? 0;
	if (held > 0) {
		banners.push({
			key: "held",
			tone: "held",
			text: t("banner.held", { n: number.format(held) }),
			action: t("banner.sendThem"),
			to: "/plan?moment=held",
		});
	}
	const { entitlements } = data;
	if (entitlements.reason === "trial" && entitlements.trialDaysLeft <= 3) {
		banners.push({
			key: "trial",
			tone: "accent",
			text: t("banner.trialEnding", { days: entitlements.trialDaysLeft }),
			action: t("banner.keepPro"),
			to: "/plan?moment=plan",
		});
	}
	const share = usageShare(data.usage.dmsSent, data.usage.dmsLimit);
	if (share?.warn && data.usage.dmsLimit) {
		banners.push({
			key: "usage",
			tone: "held",
			text: t("banner.usage", {
				used: number.format(data.usage.dmsSent),
				limit: number.format(data.usage.dmsLimit),
			}),
			action: t("banner.seePlans"),
			to: "/plan?moment=plan",
		});
	}
	const banner = banners[0];
	if (!banner) return null;
	const Icon =
		banner.tone === "fail"
			? CircleX
			: banner.tone === "held"
				? Hourglass
				: Sparkles;

	return (
		<div
			className={cn(
				"flex items-start gap-2.5 rounded-2xl border px-3.5 py-2.5 text-sm sm:items-center sm:gap-3 sm:px-4 sm:py-3",
				banner.tone === "fail" &&
					"border-fail-ink/30 bg-fail-ink/8 text-fail-ink",
				banner.tone === "held" && "border-held/40 bg-held/12 text-held-ink",
				banner.tone === "accent" && "border-brand/30 bg-brand-soft/60 text-ink",
			)}
			role={banner.tone === "fail" ? "alert" : "status"}
		>
			<Icon aria-hidden className="mt-0.5 size-4 shrink-0 sm:mt-0" />
			{/* Phone: the action sits under the text so the message keeps the full width. */}
			<div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
				<p className="min-w-0 basis-full font-medium sm:flex-1 sm:basis-auto">
					{banner.text}
				</p>
				<Link
					className="shrink-0 font-semibold underline underline-offset-4"
					to={banner.to}
					viewTransition
				>
					{banner.action}
				</Link>
			</div>
		</div>
	);
}
