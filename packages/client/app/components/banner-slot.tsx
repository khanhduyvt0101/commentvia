import { Hourglass, RefreshCw, Sparkles, TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router";
import { pickBanner } from "@/lib/banners";
import { useAccount, useTally } from "@/lib/queries";
import { useReconnectInstagram } from "@/lib/reconnect";
import { tk } from "@/lib/tokens";
import { useUpgrade } from "@/lib/upgrade";
import { cn } from "@/lib/utils";

/**
 * The shell's banner slot (spec §4): one banner at a time, by priority: disconnected > held comments > trial ending >
 * 80% of free DMs (`pickBanner`). Every count comes from the API; the upgrade actions open the sheet in place.
 * A broken Instagram connection says DMs are paused and starts the reconnect flow in place; `/connections` shows the
 * same alert on the account card, so the banner stays out of the way there.
 */
export function BannerSlot() {
	const { t, i18n } = useTranslation();
	const account = useAccount();
	const tally = useTally("7d", false);
	const openUpgrade = useUpgrade();
	const { reconnect, busy } = useReconnectInstagram();
	const { pathname } = useLocation();
	const number = new Intl.NumberFormat(i18n.resolvedLanguage);
	const data = account.data;
	if (!data) return null;

	const banner = pickBanner({
		accounts: data.accounts,
		held: tally.data?.counts.held ?? 0,
		entitlements: data.entitlements,
		usage: data.usage,
	});
	if (!banner) return null;
	if (banner.kind === "disconnected" && pathname === "/connections")
		return null;

	const tone =
		banner.kind === "disconnected"
			? "fail"
			: banner.kind === "trial"
				? "accent"
				: "held";
	const text =
		banner.kind === "disconnected"
			? t("banner.reconnectToResume", { handle: banner.handle })
			: banner.kind === "held"
				? t("banner.held", { n: number.format(banner.n) })
				: banner.kind === "trial"
					? t("banner.trialEnds", { count: banner.days })
					: t("banner.usage", {
							used: number.format(banner.used),
							limit: number.format(banner.limit),
						});
	const Icon =
		tone === "fail" ? TriangleAlert : tone === "held" ? Hourglass : Sparkles;
	const actionClass = cn(
		"inline-flex h-11 shrink-0 items-center gap-2 rounded-xl px-4 font-semibold disabled:opacity-60",
		tone === "fail" && cn(tk.accentFill, "max-sm:w-full max-sm:justify-center"),
		tone === "held" && "bg-held text-[#141218]",
		tone === "accent" && tk.accentFill,
		tk.focus,
	);

	return (
		<div
			className={cn(
				"flex items-start gap-2.5 rounded-2xl border px-3.5 py-2 text-sm sm:items-center sm:gap-3 sm:px-4",
				tone === "fail" && "border-fail-ink/30 bg-fail-ink/8 text-fail-ink",
				tone === "held" && "border-held/40 bg-held/12 text-held-ink",
				tone === "accent" && "border-brand/30 bg-brand-soft/60 text-ink",
			)}
			role={tone === "fail" ? "alert" : "status"}
		>
			<Icon aria-hidden className="mt-3 size-4 shrink-0 sm:mt-0" />
			{/* Phone: the action sits under the text so the message keeps the full width. */}
			<div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-2 justify-end">
				<p className="min-w-0 basis-full pt-2.5 font-medium sm:flex-1 sm:basis-auto sm:pt-0">
					{banner.kind === "disconnected" ? (
						<>
							<strong className="font-semibold">
								{t("banner.pausedTitle")}
							</strong>{" "}
							<span className="text-ink">{text}</span>
						</>
					) : (
						text
					)}
				</p>
				{banner.kind === "disconnected" ? (
					<button
						className={actionClass}
						disabled={busy}
						onClick={() => void reconnect()}
						type="button"
					>
						<RefreshCw
							aria-hidden
							className={cn(
								"size-4",
								busy && "animate-spin motion-reduce:animate-none",
							)}
						/>
						{t("banner.reconnect")}
					</button>
				) : (
					<button
						className={actionClass}
						onClick={() =>
							openUpgrade(banner.kind === "held" ? "held" : "plan")
						}
						type="button"
					>
						{banner.kind === "held"
							? t("banner.sendThem")
							: banner.kind === "trial"
								? t("banner.keepPro")
								: t("banner.seePlans")}
					</button>
				)}
			</div>
		</div>
	);
}
