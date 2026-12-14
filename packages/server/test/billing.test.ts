import { expect, spyOn, test, afterEach } from "bun:test";
import { getDefaultAppBaseUrl } from "@commentvia/util";
import { eq, like } from "drizzle-orm";
import { db } from "../src/db/client";
import { billingEvents, replyEvents, subscriptions } from "../src/db/schema";
import * as telemetry from "../src/telemetry";
import {
	addEvent,
	connectAccount,
	FREE,
	outcome,
} from "./support/app-fixtures";
import {
	clearBillingEnv,
	DAY,
	fakePolar,
	otherSecret,
	polarWebhook,
	reasonOf,
	SECRET,
	subscriptionEvent,
} from "./support/polar";
import { rpcClient, signUpUser } from "./support/users";

// Money: Polar webhook signature + replays, cancel keeps Pro until period end, renewals, checkout payload and typed
// errors, founding cap, held comments released on upgrade. Fake Polar (`fetch` spy); no live HTTP.
afterEach(clearBillingEnv);

test("webhook: 503 without secret; missing, wrong and stale signatures are rejected; a valid one is applied", async () => {
	const user = await signUpUser();
	const event = subscriptionEvent("subscription.active", user.id);
	expect((await polarWebhook(event)).status).toBe(503);

	process.env.POLAR_WEBHOOK_SECRET = SECRET;
	expect((await polarWebhook(event, { signature: "v1,AAAA" })).status).toBe(
		403,
	);
	expect(
		(
			await polarWebhook(event, {
				secret: otherSecret(),
			})
		).status,
	).toBe(403);
	expect(
		(await polarWebhook(event, { at: Date.now() - 6 * 60_000 })).status,
	).toBe(403);
	expect(
		(await polarWebhook(event, { at: Date.now() + 6 * 60_000 })).status,
	).toBe(403);
	expect(await reasonOf(user.cookie)).toBe("free");

	expect((await polarWebhook(event)).status).toBe(200);
	expect(await reasonOf(user.cookie)).toBe("subscription");
});

test("webhook: a replayed webhook-id changes nothing; activation is tracked once and releases held comments", async () => {
	process.env.POLAR_WEBHOOK_SECRET = SECRET;
	const user = await signUpUser();
	const account = await connectAccount(user.id, FREE);
	const held = await addEvent(null, account.id, {
		status: "held",
		hoursAgo: 2,
	});
	const tracked = spyOn(telemetry, "track");
	try {
		const id = `msg_replay_${user.id}`;
		expect(
			(
				await polarWebhook(subscriptionEvent("subscription.active", user.id), {
					id,
				})
			).status,
		).toBe(200);
		// Same delivery id, different content: ignored.
		const replay = subscriptionEvent("subscription.revoked", user.id, {
			status: "canceled",
		});
		expect((await polarWebhook(replay, { id })).status).toBe(200);
		expect(await reasonOf(user.cookie)).toBe("subscription");
		// Polar also sends created/updated for the same change: still one purchase.
		await polarWebhook(subscriptionEvent("subscription.updated", user.id));
		const purchases = tracked.mock.calls.filter(
			([name]) => name === "purchase_completed",
		);
		expect(purchases).toHaveLength(1);
		expect(purchases[0]?.[1]).toMatchObject({
			plan: "pro_monthly",
			amount_cents: 1500,
		});
		expect(purchases[0]?.[2]).toBe(user.id);
		const rows = await db
			.select()
			.from(billingEvents)
			.where(eq(billingEvents.id, id));
		expect(rows).toHaveLength(1);
		const [event] = await db
			.select()
			.from(replyEvents)
			.where(eq(replyEvents.id, held));
		expect(event?.status).toBe("queued");
	} finally {
		tracked.mockRestore();
		// seed.test counts every reply event: leave none behind (its send job cascades).
		await db.delete(replyEvents).where(eq(replyEvents.id, held));
	}
});

test("cancel keeps Pro until the period ends; revoke ends it; renewals are tracked from order.paid", async () => {
	process.env.POLAR_WEBHOOK_SECRET = SECRET;
	const user = await signUpUser();
	await connectAccount(user.id, FREE);
	const tracked = spyOn(telemetry, "track");
	try {
		await polarWebhook(subscriptionEvent("subscription.active", user.id));
		await polarWebhook(
			subscriptionEvent("subscription.canceled", user.id, {
				cancel_at_period_end: true,
			}),
		);
		expect(await reasonOf(user.cookie)).toBe("subscription");
		const plan = await rpcClient(user.cookie).plan.get();
		expect(plan.billing).toMatchObject({
			cancelAtPeriodEnd: true,
			canManage: true,
		});
		expect(
			tracked.mock.calls.filter(([name]) => name === "subscription_cancelled"),
		).toHaveLength(1);

		await polarWebhook({
			type: "order.paid",
			data: {
				id: `ord_${user.id}`,
				billing_reason: "subscription_cycle",
				net_amount: 1500,
				currency: "usd",
				customer_id: `cus_${user.id}`,
				customer: { external_id: user.id },
			},
		});
		expect(
			tracked.mock.calls.find(([name]) => name === "subscription_renewed")?.[1],
		).toEqual({
			order_id: `ord_${user.id}`,
			amount_cents: 1500,
			currency: "usd",
		});

		// Status canceled while the paid period still runs: Pro.
		await polarWebhook(
			subscriptionEvent("subscription.updated", user.id, {
				status: "canceled",
			}),
		);
		expect(await reasonOf(user.cookie)).toBe("subscription");
		await polarWebhook(
			subscriptionEvent("subscription.revoked", user.id, {
				status: "canceled",
			}),
		);
		expect(await reasonOf(user.cookie)).toBe("free");
	} finally {
		tracked.mockRestore();
	}
});

test("checkout: Polar gets our user id, email, success url and plan metadata; typed errors otherwise", async () => {
	const user = await signUpUser();
	const client = rpcClient(user.cookie);
	expect(await outcome(client.billing.checkout({ plan: "pro_monthly" }))).toBe(
		"billing_unavailable",
	);

	process.env.POLAR_ACCESS_TOKEN = "polar_oat_test";
	const polar = fakePolar();
	try {
		const result = await client.billing.checkout({ plan: "pro_yearly" });
		expect(result.url).toBe("https://polar.test/checkout/abc");
		const call = polar.calls[0];
		expect(call?.path).toBe("sandbox-api.polar.sh/v1/checkouts/");
		expect(call?.headers.get("authorization")).toBe("Bearer polar_oat_test");
		expect(call?.headers.get("polar-version")).toBe("2026-10");
		expect(call?.body).toMatchObject({
			products: ["c15c5003-2a01-4fc1-8f94-03b9f1fbb048"],
			external_customer_id: user.id,
			success_url: `${getDefaultAppBaseUrl()}/plan?checkout=done`,
			metadata: { plan: "pro_yearly", user_id: user.id },
		});
		expect(String(call?.body.customer_email)).toContain("@example.com");
		// No billing account yet: no portal.
		expect(await outcome(client.billing.portal())).toBe("no_billing_account");
	} finally {
		polar.restore();
	}

	// The provider refuses (e.g. payments not enabled for the organization yet).
	const refused = fakePolar(403);
	try {
		expect(
			await outcome(client.billing.checkout({ plan: "pro_monthly" })),
		).toBe("billing_unavailable");
	} finally {
		refused.restore();
	}

	// Already Pro by subscription: no second checkout; the portal opens for the stored customer.
	await db.insert(subscriptions).values({
		userId: user.id,
		plan: "pro_monthly",
		status: "active",
		polarCustomerId: "cus_portal",
	});
	const portal = fakePolar();
	try {
		expect(await outcome(client.billing.checkout({ plan: "pro_yearly" }))).toBe(
			"already_subscribed",
		);
		expect((await client.billing.portal()).url).toBe(
			"https://polar.test/portal/abc",
		);
		expect(portal.calls[0]?.body).toMatchObject({ customer_id: "cus_portal" });
	} finally {
		portal.restore();
	}
});

test("founding cap: 200 seats taken = founding_sold_out; an invited (comp) account keeps the founding right", async () => {
	process.env.POLAR_ACCESS_TOKEN = "polar_oat_test";
	const seats = Array.from({ length: 200 }, (_, i) => ({
		userId: `seat_holder_${i}`,
		plan: "pro_founding_yearly",
		status: i % 2 ? "active" : "canceled",
		currentPeriodEnd: new Date(Date.now() + 10 * DAY),
		founding: true,
	}));
	const buyer = await signUpUser();
	const invited = await signUpUser();
	await db.insert(subscriptions).values({
		userId: invited.id,
		compUntil: new Date(Date.now() + 300 * DAY),
	});
	const polar = fakePolar();
	try {
		await db.insert(subscriptions).values(seats);
		expect(await rpcClient().pricing.foundingSeats()).toEqual({
			seatsLeft: 0,
			total: 200,
		});
		expect(
			await outcome(
				rpcClient(buyer.cookie).billing.checkout({
					plan: "pro_founding_yearly",
				}),
			),
		).toBe("founding_sold_out");
		expect(
			await outcome(
				rpcClient(invited.cookie).billing.checkout({
					plan: "pro_founding_yearly",
				}),
			),
		).toBe("ok");
		expect(
			(await rpcClient(invited.cookie).plan.get()).billing.foundingEligible,
		).toBe(true);
		// A cancelled seat whose period ended frees its seat.
		await db
			.update(subscriptions)
			.set({ currentPeriodEnd: new Date(Date.now() - DAY) })
			.where(eq(subscriptions.userId, "seat_holder_0"));
		expect((await rpcClient().pricing.foundingSeats()).seatsLeft).toBe(1);
	} finally {
		polar.restore();
		await db
			.delete(subscriptions)
			.where(like(subscriptions.userId, "seat_holder_%"));
	}
});
