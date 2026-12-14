import { useEffect } from "react";
import { useSearchParams } from "react-router";
import { momentFrom } from "@/lib/plan-sheet";
import { useUpgradeState } from "@/lib/upgrade";
import HomeRoute from "@/routes/home";

export const meta = () => [{ title: "Plan · CommentVia" }];

/**
 * `/plan` (spec §4, §5.7): Home with the upgrade sheet open over it. `?moment=<code>` orders the Pro gains;
 * `?checkout=done` (the checkout's return URL) shows the confirmation poll. Closing the sheet goes to `/`.
 */
export default function PlanRoute() {
	const context = useUpgradeState();
	const [params] = useSearchParams();
	const moment = momentFrom(params.get("moment"));
	const returning = params.get("checkout") === "done";
	const openUpgrade = context?.openUpgrade;

	useEffect(() => {
		openUpgrade?.(moment, { returning });
	}, [openUpgrade, moment, returning]);

	return <HomeRoute />;
}
