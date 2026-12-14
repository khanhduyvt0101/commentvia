/**
 * `billing.checkout`, `billing.portal` and the plan screen's billing state (T5, pricing.md §2-4). Checkouts are
 * created server-side for our user id; founding is refused once the seats are gone unless the account was invited
 * (it keeps the founding right after its comp). Every provider failure is the typed `billing_unavailable`.
 */
import {
	FOUNDING_SEATS,
	getDefaultAppBaseUrl,
	type PaidPlanId,
} from "@commentvia/util";
import { sql } from "drizzle-orm";
import { appError, notFound } from "./app-errors";
import { productIdFor } from "./billing-config";
import { db } from "./db/client";
import {
	createCheckout,
	createPortalSession,
	PolarError,
	polarConfigured,
} from "./polar";
import {
	countFoundingSeats,
	getSubscription,
	isPaidPro,
} from "./subscriptions";

const appUrl = (path: string) =>
	`${getDefaultAppBaseUrl().replace(/\/+$/, "")}${path}`;

const userEmail = async (userId: string) => {
	const result = await db.execute<{ email: string }>(
		sql`select email from "user" where id = ${userId}`,
	);
	const email = result.rows[0]?.email;
	if (!email) throw notFound("User");
	return email;
};

export const startCheckout = async (
	userId: string,
	plan: PaidPlanId,
	now = new Date(),
) => {
	if (!polarConfigured()) throw appError("billing_unavailable");
	const row = await getSubscription(userId);
	if (isPaidPro(row, now)) throw appError("already_subscribed");
	if (
		plan === "pro_founding_yearly" &&
		!row?.compUntil &&
		(await countFoundingSeats(now)) >= FOUNDING_SEATS
	) {
		throw appError("founding_sold_out");
	}
	try {
		return await createCheckout({
			productId: productIdFor(plan),
			userId,
			email: await userEmail(userId),
			successUrl: appUrl("/plan?checkout=done"),
			returnUrl: appUrl("/plan"),
			metadata: { plan, user_id: userId },
		});
	} catch (error) {
		if (error instanceof PolarError) {
			throw appError("billing_unavailable");
		}
		throw error;
	}
};

export const openPortal = async (userId: string) => {
	if (!polarConfigured()) throw appError("billing_unavailable");
	const row = await getSubscription(userId);
	if (!row?.polarCustomerId) throw appError("no_billing_account");
	try {
		return await createPortalSession({
			customerId: row.polarCustomerId,
			userId,
			returnUrl: appUrl("/plan"),
		});
	} catch (error) {
		if (error instanceof PolarError) {
			throw appError("billing_unavailable");
		}
		throw error;
	}
};

/** `plan.get`'s `billing` block. */
export const loadBillingState = async (
	userId: string,
	seatsLeft: number,
	now = new Date(),
) => {
	const row = await getSubscription(userId);
	const paid = isPaidPro(row, now);
	return {
		plan: row?.plan ?? "free",
		status: paid ? (row?.status ?? null) : null,
		currentPeriodEnd: paid
			? (row?.currentPeriodEnd?.toISOString() ?? null)
			: null,
		cancelAtPeriodEnd: paid ? (row?.cancelAtPeriodEnd ?? false) : false,
		canManage: Boolean(row?.polarCustomerId),
		foundingEligible: seatsLeft > 0 || Boolean(row?.compUntil),
		compUntil: row?.compUntil?.toISOString() ?? null,
	};
};
