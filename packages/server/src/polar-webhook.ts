/**
 * `POST /webhooks/polar` (the endpoint registered in Polar, `polar.md`). Standard Webhooks signature over
 * `<webhook-id>.<webhook-timestamp>.<raw body>` (HMAC-SHA256, base64, `v1,<sig>` entries), checked timing-safe
 * before anything is parsed, with a 5-minute timestamp window. Polar secrets are `whsec_<base64 key>`; secrets made
 * before 2026-09-08 used the UTF-8 bytes of the whole string, so both keys are tried (as Polar's SDK does). No secret
 * = 503. Each `webhook-id` is applied once (`billing_events`, same transaction as the change); a failure answers 500
 * so Polar redelivers. Payloads hold emails: never log them.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { polarEnv } from "./billing-config";
import { type BillingEffect, applyBillingEvent } from "./billing-sync";
import { db } from "./db/client";
import { billingEvents } from "./db/schema";
import { releaseHeld } from "./housekeeping";
import { captureHandled, track } from "./telemetry";

const TOLERANCE_S = 5 * 60;

const text = (body: string, status: number) =>
	new Response(body, { status, headers: { "Content-Type": "text/plain" } });

const signingKeys = (secret: string): Buffer[] => {
	const keys = [Buffer.from(secret, "utf8")];
	const encoded = secret.startsWith("whsec_") ? secret.slice(6) : secret;
	const decoded = Buffer.from(encoded, "base64");
	if (decoded.length > 0) keys.unshift(decoded);
	return keys;
};

const sign = (key: Buffer, id: string, timestamp: string, body: string) =>
	createHmac("sha256", key).update(`${id}.${timestamp}.${body}`).digest();

/** `v1,<base64>` for tests and tools (Standard Webhooks key = the base64 part of `whsec_...`). */
export const signPolarPayload = (
	secret: string,
	id: string,
	timestamp: string,
	body: string,
) =>
	`v1,${sign(signingKeys(secret)[0] as Buffer, id, timestamp, body).toString("base64")}`;

export type SignatureCheck = "ok" | "missing" | "stale" | "bad_signature";

export const verifyPolarSignature = (
	headers: Headers,
	body: string,
	secret: string,
	nowMs = Date.now(),
): SignatureCheck => {
	const id = headers.get("webhook-id");
	const timestamp = headers.get("webhook-timestamp");
	const signature = headers.get("webhook-signature");
	if (!(id && timestamp && signature)) return "missing";
	const seconds = Number(timestamp);
	if (
		!Number.isFinite(seconds) ||
		Math.abs(nowMs / 1000 - seconds) > TOLERANCE_S
	) {
		return "stale";
	}
	const given = signature
		.split(" ")
		.map((entry) => entry.split(",", 2))
		.filter(([version, value]) => version === "v1" && value)
		.map(([, value]) => Buffer.from(value as string, "base64"));
	for (const key of signingKeys(secret)) {
		const expected = sign(key, id, timestamp, body);
		if (
			given.some(
				(candidate) =>
					candidate.length === expected.length &&
					timingSafeEqual(candidate, expected),
			)
		) {
			return "ok";
		}
	}
	return "bad_signature";
};

const runEffect = async (effect: BillingEffect) => {
	if (effect.kind === "activated") {
		track(
			"purchase_completed",
			{
				plan: effect.plan,
				amount_cents: effect.amountCents,
				currency: effect.currency,
				...(effect.orderId ? { order_id: effect.orderId } : {}),
			},
			effect.userId,
		);
		await releaseHeld(effect.userId);
	} else if (effect.kind === "cancelled") {
		track(
			"subscription_cancelled",
			{
				plan: effect.plan,
				...(effect.reason ? { reason: effect.reason } : {}),
			},
			effect.userId,
		);
	} else {
		track(
			"subscription_renewed",
			{
				order_id: effect.orderId,
				amount_cents: effect.amountCents,
				currency: effect.currency,
			},
			effect.userId,
		);
	}
};

export const handlePolarWebhook = async (
	request: Request,
	now = new Date(),
): Promise<Response> => {
	const secret = process.env.POLAR_WEBHOOK_SECRET ?? "";
	if (!secret) return text("Billing webhooks are not configured", 503);
	const body = await request.text();
	const check = verifyPolarSignature(
		request.headers,
		body,
		secret,
		now.getTime(),
	);
	if (check !== "ok") {
		track("webhook_rejected", {
			provider: "polar",
			reason: "bad_signature",
			is_internal: polarEnv() !== "production",
		});
		return text("Invalid signature", 403);
	}
	let event: { type?: unknown; data?: unknown } | null;
	try {
		event = JSON.parse(body);
	} catch {
		event = null;
	}
	if (!event || typeof event !== "object") {
		track("webhook_rejected", {
			provider: "polar",
			reason: "invalid_payload",
			is_internal: polarEnv() !== "production",
		});
		return text("Invalid payload", 400);
	}
	const { data } = event;
	const type = typeof event.type === "string" ? event.type : "unknown";
	const id = request.headers.get("webhook-id") as string;
	let effects: BillingEffect[] = [];
	try {
		effects = await db.transaction(async (tx) => {
			const [fresh] = await tx
				.insert(billingEvents)
				.values({ id, type, receivedAt: now })
				.onConflictDoNothing()
				.returning({ id: billingEvents.id });
			if (!fresh) return [];
			return applyBillingEvent(tx, type, data, now);
		});
	} catch (error) {
		const kind = error instanceof Error ? error.name : "unknown";
		captureHandled(new Error(`polar webhook failed: ${kind}`), {
			where: "polar_webhook",
			type,
		});
		return text("Retry later", 500);
	}
	// Sandbox (test-mode) billing events are ours, not users' (tracking.md rule 6).
	track("webhook_received", {
		provider: "polar",
		event_type: type,
		is_internal: polarEnv() !== "production",
	});
	for (const effect of effects) {
		try {
			await runEffect(effect);
		} catch (error) {
			// The subscription is saved and Polar must not redeliver for this; the error is reported for a manual release.
			captureHandled(error, {
				where: "polar_webhook_effect",
				kind: effect.kind,
			});
		}
	}
	return text("ok", 200);
};
