/**
 * Usage and founding seats for `account.get` / `plan.get`. The plan decision itself lives in `src/engine.ts`
 * (`loadEntitlementInput`, the ONE seam billing extends, and `loadEntitlements`).
 */
import { FOUNDING_SEATS } from "@commentvia/util";
import { and, eq, inArray, sum } from "drizzle-orm";
import { db } from "./db/client";
import { igAccounts, usageMonthly } from "./db/schema";
import { monthKey } from "./engine";
import { countFoundingSeats } from "./subscriptions";

/** DMs sent this calendar month (UTC) across the user's accounts (`usage_monthly`, what the Free cap counts). */
export const loadMonthUsage = async (
	userId: string,
	dmsLimit: number | null,
	now = new Date(),
) => {
	const month = monthKey(now);
	const [row] = await db
		.select({ sent: sum(usageMonthly.dmsSent) })
		.from(usageMonthly)
		.where(
			and(
				eq(usageMonthly.month, month),
				inArray(
					usageMonthly.igAccountId,
					db
						.select({ id: igAccounts.id })
						.from(igAccounts)
						.where(eq(igAccounts.userId, userId)),
				),
			),
		);
	return { month, dmsSent: Number(row?.sent ?? 0), dmsLimit };
};

/** Founding seats taken: live founding subscriptions + cancelled ones still inside their paid period. */
export const countFoundingSeatsTaken = (): Promise<number> =>
	countFoundingSeats();

export const loadFoundingSeats = async () => {
	const taken = await countFoundingSeatsTaken();
	return {
		total: FOUNDING_SEATS,
		seatsLeft: Math.max(0, FOUNDING_SEATS - taken),
	};
};
