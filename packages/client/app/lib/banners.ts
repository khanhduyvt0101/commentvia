/**
 * The shell's banner (design-spec §4): one at a time, by priority disconnected > held comments > trial ending
 * (3 days or less) > 80% of the free DMs. Pure; every number comes from `account.get` / `tally.get`.
 */
import { usageShare } from "./format";

export type BannerInput = {
	accounts: { username: string; status: string }[];
	held: number;
	entitlements: { reason: string; trialDaysLeft: number };
	usage: { dmsSent: number; dmsLimit: number | null };
};

export type Banner =
	| { kind: "disconnected"; handle: string }
	| { kind: "held"; n: number }
	| { kind: "trial"; days: number }
	| { kind: "usage"; used: number; limit: number };

export const TRIAL_BANNER_DAYS = 3;

export const pickBanner = (input: BannerInput): Banner | null => {
	const broken = input.accounts.find((item) => item.status !== "connected");
	if (broken) return { kind: "disconnected", handle: broken.username };
	if (input.held > 0) return { kind: "held", n: input.held };
	const { entitlements } = input;
	if (
		entitlements.reason === "trial" &&
		entitlements.trialDaysLeft > 0 &&
		entitlements.trialDaysLeft <= TRIAL_BANNER_DAYS
	) {
		return { kind: "trial", days: entitlements.trialDaysLeft };
	}
	const { dmsSent, dmsLimit } = input.usage;
	if (dmsLimit && usageShare(dmsSent, dmsLimit)?.warn) {
		return { kind: "usage", used: dmsSent, limit: dmsLimit };
	}
	return null;
};
