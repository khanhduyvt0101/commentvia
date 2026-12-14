/**
 * Applies a verified Polar webhook event to `subscriptions` inside the caller's transaction and returns the effects
 * to run after commit (telemetry money facts, `releaseHeld`). Users are found by the Polar customer's external id
 * (our user id, set at checkout), then checkout metadata `user_id`, then stored Polar ids. State-based transitions
 * keep the effects once-only across the several events Polar sends for one change.
 */
import { type PaidPlanId, paidPlanIdSchema } from "@commentvia/util";
import { eq, or, sql } from "drizzle-orm";
import { planForProduct } from "./billing-config";
import type { db } from "./db/client";
import { subscriptions } from "./db/schema";
import {
	isPaidPro,
	LIVE_STATUSES,
	type SubscriptionRow,
} from "./subscriptions";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Metadata = Record<string, unknown> | null | undefined;

export type PolarSubscription = {
	id: string;
	status: string;
	current_period_end?: string | null;
	cancel_at_period_end?: boolean;
	amount?: number;
	currency?: string;
	product_id?: string;
	customer_id?: string;
	customer_cancellation_reason?: string | null;
	metadata?: Metadata;
	customer?: { id?: string; external_id?: string | null } | null;
	product?: { metadata?: Metadata } | null;
};

type PolarOrder = {
	id: string;
	billing_reason?: string;
	net_amount?: number;
	currency?: string;
	customer_id?: string;
	customer?: { external_id?: string | null } | null;
	metadata?: Metadata;
	subscription?: PolarSubscription | null;
};

type PolarCustomerState = {
	id?: string;
	external_id?: string | null;
	active_subscriptions?: PolarSubscription[];
};

export type BillingEffect =
	| {
			kind: "activated";
			userId: string;
			plan: PaidPlanId;
			amountCents: number;
			currency: string;
			orderId?: string;
	  }
	| { kind: "cancelled"; userId: string; plan: string; reason?: string }
	| {
			kind: "renewed";
			userId: string;
			orderId: string;
			amountCents: number;
			currency: string;
	  };

const CANCELLED = new Set(["canceled", "cancelled", "revoked"]);

const metaString = (metadata: Metadata, key: string) => {
	const value = metadata?.[key];
	return typeof value === "string" && value ? value : undefined;
};

const planOf = (sub: PolarSubscription): PaidPlanId | undefined => {
	const fromProduct = planForProduct(sub.product_id);
	if (fromProduct) return fromProduct;
	const named =
		metaString(sub.metadata, "plan") ??
		metaString(sub.product?.metadata, "plan");
	const parsed = paidPlanIdSchema.safeParse(named);
	return parsed.success ? parsed.data : undefined;
};

/** Our user id for a Polar object; null when it names nobody we know (the event is acknowledged and ignored). */
const findUser = async (
	tx: Tx,
	ids: {
		externalId?: string | null;
		metadata?: Metadata;
		customerId?: string;
		subscriptionId?: string;
	},
) => {
	let userId = ids.externalId || metaString(ids.metadata, "user_id");
	if (!userId && (ids.customerId || ids.subscriptionId)) {
		const [row] = await tx
			.select({ userId: subscriptions.userId })
			.from(subscriptions)
			.where(
				or(
					ids.subscriptionId
						? eq(subscriptions.polarSubscriptionId, ids.subscriptionId)
						: undefined,
					ids.customerId
						? eq(subscriptions.polarCustomerId, ids.customerId)
						: undefined,
				),
			);
		userId = row?.userId;
	}
	if (!userId) return null;
	const known = await tx.execute<{ id: string }>(
		sql`select id from "user" where id = ${userId}`,
	);
	return known.rows[0] ? userId : null;
};

const lockRow = async (tx: Tx, userId: string): Promise<SubscriptionRow> => {
	await tx.insert(subscriptions).values({ userId }).onConflictDoNothing();
	const [row] = await tx
		.select()
		.from(subscriptions)
		.where(eq(subscriptions.userId, userId))
		.for("update");
	if (!row) throw new Error("subscription row missing");
	return row;
};

const cancelling = (
	row: Pick<SubscriptionRow, "status" | "cancelAtPeriodEnd">,
) => row.cancelAtPeriodEnd || CANCELLED.has(row.status ?? "");

/** Writes one Polar subscription onto the user's row; returns the transitions it caused. */
const applySubscription = async (
	tx: Tx,
	userId: string,
	sub: PolarSubscription,
	options: { revoked: boolean; orderId?: string; now: Date },
): Promise<BillingEffect[]> => {
	const plan = planOf(sub);
	if (!plan) {
		console.warn("polar webhook: subscription for an unknown product ignored");
		return [];
	}
	const before = await lockRow(tx, userId);
	const status = options.revoked ? "revoked" : sub.status;
	const sameSub = before.polarSubscriptionId === sub.id;
	// A late event of an older subscription never overrides a newer live one.
	if (
		before.polarSubscriptionId &&
		!sameSub &&
		isPaidPro(before, options.now) &&
		!(LIVE_STATUSES as readonly string[]).includes(status)
	) {
		return [];
	}
	const after = {
		// The owner keeps plan `owner` even when testing a checkout.
		plan: before.plan === "owner" ? "owner" : plan,
		status,
		polarCustomerId:
			sub.customer_id ?? sub.customer?.id ?? before.polarCustomerId,
		polarSubscriptionId: sub.id,
		currentPeriodEnd: sub.current_period_end
			? new Date(sub.current_period_end)
			: before.currentPeriodEnd,
		cancelAtPeriodEnd: sub.cancel_at_period_end ?? false,
		founding: plan === "pro_founding_yearly",
	};
	await tx
		.update(subscriptions)
		.set(after)
		.where(eq(subscriptions.userId, userId));

	const effects: BillingEffect[] = [];
	if (!isPaidPro(before, options.now) && isPaidPro(after, options.now)) {
		effects.push({
			kind: "activated",
			userId,
			plan,
			amountCents: sub.amount ?? 0,
			currency: sub.currency ?? "usd",
			...(options.orderId ? { orderId: options.orderId } : {}),
		});
	}
	if (sameSub && !cancelling(before) && cancelling(after)) {
		effects.push({
			kind: "cancelled",
			userId,
			plan,
			...(sub.customer_cancellation_reason
				? { reason: sub.customer_cancellation_reason }
				: {}),
		});
	}
	return effects;
};

/** The events the production endpoint subscribes to (`polar.md`); anything else is acknowledged unchanged. */
export const applyBillingEvent = async (
	tx: Tx,
	type: string,
	data: unknown,
	now: Date,
): Promise<BillingEffect[]> => {
	if (type.startsWith("subscription.")) {
		const sub = data as PolarSubscription;
		if (!sub?.id) return [];
		const userId = await findUser(tx, {
			externalId: sub.customer?.external_id,
			metadata: sub.metadata,
			customerId: sub.customer_id,
			subscriptionId: sub.id,
		});
		if (!userId) return [];
		return applySubscription(tx, userId, sub, {
			revoked: type === "subscription.revoked",
			now,
		});
	}
	if (type === "order.paid") {
		const order = data as PolarOrder;
		if (!order?.id) return [];
		const userId = await findUser(tx, {
			externalId: order.customer?.external_id,
			metadata: order.metadata,
			customerId: order.customer_id,
			subscriptionId: order.subscription?.id,
		});
		if (!userId) return [];
		const effects = order.subscription
			? await applySubscription(
					tx,
					userId,
					{ customer_id: order.customer_id, ...order.subscription },
					{ revoked: false, orderId: order.id, now },
				)
			: [];
		if (order.billing_reason === "subscription_cycle") {
			effects.push({
				kind: "renewed",
				userId,
				orderId: order.id,
				amountCents: order.net_amount ?? 0,
				currency: order.currency ?? "usd",
			});
		}
		return effects;
	}
	if (type === "customer.state_changed") {
		const state = data as PolarCustomerState;
		const userId = await findUser(tx, {
			externalId: state?.external_id,
			customerId: state?.id,
		});
		if (!userId) return [];
		const active = state.active_subscriptions?.[0];
		if (active) {
			return applySubscription(
				tx,
				userId,
				{ customer_id: state.id, ...active },
				{ revoked: false, now },
			);
		}
		// No live subscription: only remember the customer (downgrades come from the subscription events).
		if (state.id) {
			const row = await lockRow(tx, userId);
			if (!row.polarCustomerId) {
				await tx
					.update(subscriptions)
					.set({ polarCustomerId: state.id })
					.where(eq(subscriptions.userId, userId));
			}
		}
		return [];
	}
	return [];
};
