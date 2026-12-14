/**
 * Daily refresh of long-lived Instagram tokens that expire within 10 days (they last 60 days; a refresh needs the
 * token to be valid and at least 24 h old). Started from `src/index.ts` only (never in tests). An expired or
 * rejected token marks the account `needs_reconnect` so the app can ask the user to connect again.
 */
import { eq } from "drizzle-orm";
import { decryptToken, encryptToken } from "./crypto";
import { db } from "./db/client";
import { igAccounts } from "./db/schema";
import {
	getInstagramConfig,
	InstagramApiError,
	refreshLongLived,
} from "./instagram";

const DAY_MS = 24 * 60 * 60 * 1000;
export const REFRESH_WINDOW_DAYS = 10;

type RefreshCandidate = {
	id: string;
	status: string;
	tokenExpiresAt: Date | null;
	connectedAt: Date;
};

export type RefreshPlan = { refresh: string[]; expired: string[] };

/** Pure: which connected accounts to refresh now, and which have already expired (need a reconnect). */
export const planTokenRefresh = (
	accounts: RefreshCandidate[],
	now: Date,
	windowDays = REFRESH_WINDOW_DAYS,
): RefreshPlan => {
	const plan: RefreshPlan = { refresh: [], expired: [] };
	for (const account of accounts) {
		if (account.status !== "connected" || !account.tokenExpiresAt) {
			continue;
		}
		const left = account.tokenExpiresAt.getTime() - now.getTime();
		if (left <= 0) {
			plan.expired.push(account.id);
		} else if (
			left < windowDays * DAY_MS &&
			now.getTime() - account.connectedAt.getTime() >= DAY_MS
		) {
			plan.refresh.push(account.id);
		}
	}
	return plan;
};

export const refreshExpiringTokens = async (now = new Date()) => {
	const config = getInstagramConfig();
	if (!config) {
		return { refreshed: 0, failed: 0, expired: 0 };
	}
	const accounts = await db
		.select()
		.from(igAccounts)
		.where(eq(igAccounts.status, "connected"));
	const plan = planTokenRefresh(accounts, now);
	const byId = new Map(accounts.map((account) => [account.id, account]));
	let refreshed = 0;
	let failed = 0;

	for (const id of plan.expired) {
		await db
			.update(igAccounts)
			.set({ status: "needs_reconnect" })
			.where(eq(igAccounts.id, id));
	}
	for (const id of plan.refresh) {
		const account = byId.get(id);
		if (!account) {
			continue;
		}
		try {
			const token = decryptToken(account.accessTokenEnc, config.tokenKey);
			const next = await refreshLongLived(token, now);
			await db
				.update(igAccounts)
				.set({
					accessTokenEnc: encryptToken(next.accessToken, config.tokenKey),
					tokenExpiresAt: next.expiresAt,
				})
				.where(eq(igAccounts.id, id));
			refreshed += 1;
		} catch (error) {
			failed += 1;
			if (error instanceof InstagramApiError && error.authFailed) {
				await db
					.update(igAccounts)
					.set({ status: "needs_reconnect" })
					.where(eq(igAccounts.id, id));
			}
			// Account id and step/kind only: never the token (a fetch error can carry the URL with it).
			const detail =
				error instanceof InstagramApiError
					? error.message
					: error instanceof Error
						? error.name
						: "failed";
			console.warn(`token refresh ${id}: ${detail}`);
		}
	}
	return { refreshed, failed, expired: plan.expired.length };
};

/** In-process daily job (first run 1 minute after start). Returns a stop function. */
export const startTokenRefreshJob = (
	onError: (error: unknown) => void = console.warn,
) => {
	const run = () => {
		refreshExpiringTokens().catch(onError);
	};
	const first = setTimeout(run, 60 * 1000);
	const daily = setInterval(run, DAY_MS);
	return () => {
		clearTimeout(first);
		clearInterval(daily);
	};
};
