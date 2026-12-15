/**
 * The send worker (started from `src/index.ts`, never in tests): every second it claims due `send_jobs` with
 * `FOR UPDATE SKIP LOCKED`, paces DMs per account (`@commentvia/util` nextSendAt/consumeSend, default 600/hour) and
 * calls Instagram through the injected `GraphClient`. Rate limits back off; auth errors mark the account
 * `needs_reconnect`; other errors fail the event after 3 attempts. Never logs tokens or message text.
 */
import {
	consumeSend,
	DEFAULT_PER_HOUR,
	etaFor,
	HELD_DAYS,
	nextSendAt,
} from "@commentvia/util";
import { and, asc, eq, inArray, isNull, lte, or, sql } from "drizzle-orm";
import { decryptToken, getTokenKey } from "./crypto";
import { db } from "./db/client";
import {
	igAccounts,
	keywordRules,
	replyEvents,
	type SelectSendJob,
	sendJobs,
} from "./db/schema";
import { countSentDm, loadEntitlements, newId } from "./engine";
import {
	type GraphClient,
	instagramGraphClient,
	type OutgoingMessage,
} from "./graph-client";
import { InstagramApiError } from "./instagram";
import { getPublicOrigins } from "./meta";
import {
	composeDm,
	followPromptMessage,
	pickPublicReply,
	tapFirstMessage,
} from "./messages";
import { ruleMessageLanguage } from "./message-texts";

const DAY_MS = 86_400_000;
const MINUTE_MS = 60_000;
/** A claimed job whose worker died is picked up again after this. */
const STALE_LOCK_MS = 5 * MINUTE_MS;
export const MAX_ATTEMPTS = 3;

export type WorkerOptions = {
	client: GraphClient;
	now?: Date;
	perHour?: number;
	batch?: number;
	tokenKey?: Buffer;
};

export type TickResult = {
	sent: number;
	deferred: number;
	retried: number;
	failed: number;
};

const DM_KINDS = new Set(["private_reply", "link_message", "follow_prompt"]);

/** Inbox Assist "tap first" stays off until Meta's support for quick replies in private replies is verified. */
export const tapFirstEnabled = () => process.env.COMMENTVIA_TAP_FIRST === "on";

const claimJobs = (now: Date, batch: number) =>
	db.transaction(async (tx) => {
		const due = await tx
			.select({ id: sendJobs.id })
			.from(sendJobs)
			.where(
				and(
					lte(sendJobs.runAfter, now),
					or(
						isNull(sendJobs.lockedAt),
						lte(sendJobs.lockedAt, new Date(now.getTime() - STALE_LOCK_MS)),
					),
				),
			)
			.orderBy(asc(sendJobs.runAfter), asc(sendJobs.createdAt))
			.limit(batch)
			.for("update", { skipLocked: true });
		if (due.length === 0) return [];
		const ids = due.map((job) => job.id);
		return tx
			.update(sendJobs)
			.set({ lockedAt: now })
			.where(inArray(sendJobs.id, ids))
			.returning();
	});

const finish = (jobId: string) =>
	db.delete(sendJobs).where(eq(sendJobs.id, jobId));

const failEvent = (eventId: string, reason: string) =>
	db
		.update(replyEvents)
		.set({ status: "failed", reason })
		.where(eq(replyEvents.id, eventId));

/**
 * Takes a pacing token for the account, or returns when the next one is free. `queuedAhead` spreads jobs deferred
 * in the same tick over the following tokens instead of re-claiming them all at the next one.
 */
const takeSendToken = (
	accountId: string,
	now: Date,
	perHour: number,
	queuedAhead: number,
) =>
	db.transaction(async (tx) => {
		const [row] = await tx
			.select({ pacing: igAccounts.pacingState })
			.from(igAccounts)
			.where(eq(igAccounts.id, accountId))
			.for("update");
		const state = row?.pacing ?? null;
		if (nextSendAt(state, now, perHour).getTime() > now.getTime()) {
			return etaFor(queuedAhead + 1, state, now, perHour);
		}
		await tx
			.update(igAccounts)
			.set({ pacingState: consumeSend(state, now, perHour) })
			.where(eq(igAccounts.id, accountId));
		return null;
	});

const backoffMs = (attempts: number) =>
	Math.min(30 * MINUTE_MS, MINUTE_MS * 2 ** Math.max(0, attempts - 1));

const loadJobContext = async (job: SelectSendJob) => {
	const [row] = await db
		.select({ event: replyEvents, account: igAccounts, rule: keywordRules })
		.from(replyEvents)
		.innerJoin(igAccounts, eq(replyEvents.igAccountId, igAccounts.id))
		.innerJoin(keywordRules, eq(replyEvents.ruleId, keywordRules.id))
		.where(eq(replyEvents.id, job.replyEventId));
	return row;
};

type JobContext = NonNullable<Awaited<ReturnType<typeof loadJobContext>>>;

const trackedLink = (code: string | null) =>
	code ? `${getPublicOrigins().apiUrl}/l/${code}` : null;

/** Sends one job's Instagram call; returns what to record on success. */
const send = async (
	job: SelectSendJob,
	ctx: JobContext,
	client: GraphClient,
	token: string,
	now: Date,
) => {
	const { event, account, rule } = ctx;
	const entitlements = await loadEntitlements(account.userId, now);
	const branding = entitlements.limits.brandingLine;
	const language = ruleMessageLanguage(rule);
	const linkDm = (): OutgoingMessage => ({
		text: composeDm(rule, {
			trackedLink: trackedLink(event.linkCode),
			branding,
			language,
		}),
	});

	if (job.kind === "private_reply") {
		const tapFirst =
			tapFirstEnabled() && rule.inboxAssist && entitlements.limits.inboxAssist;
		const result = await client.sendPrivateReply({
			token,
			igUserId: account.igUserId,
			commentId: String(event.commentId),
			message: tapFirst ? tapFirstMessage(rule, event.id, language) : linkDm(),
		});
		await db.transaction(async (tx) => {
			await tx
				.update(replyEvents)
				.set({
					status: sql`case when ${replyEvents.status} = 'opened' then ${replyEvents.status} else 'sent' end`,
					reason: null,
					sentAt: now,
					dmMessageId: result.messageId,
				})
				.where(eq(replyEvents.id, event.id));
			await countSentDm(tx, account.id, now);
			await tx
				.update(keywordRules)
				.set({ sent: sql`${keywordRules.sent} + 1` })
				.where(eq(keywordRules.id, rule.id));
			await tx.insert(sendJobs).values({
				id: newId("job"),
				igAccountId: account.id,
				replyEventId: event.id,
				kind: "public_reply",
				runAfter: now,
			});
		});
		return;
	}

	if (job.kind === "public_reply") {
		const text = pickPublicReply(
			rule,
			rule.sent,
			entitlements.limits.replyVariants,
			language,
		);
		await client.replyToComment({
			token,
			commentId: String(event.commentId),
			text,
		});
		await db
			.update(replyEvents)
			.set({ reply: text })
			.where(eq(replyEvents.id, event.id));
		return;
	}

	const recipientId = String(job.recipientId);
	if (job.kind === "follow_prompt") {
		await client.sendMessage({
			token,
			igUserId: account.igUserId,
			recipientId,
			message: followPromptMessage(account.username, event.id, language),
		});
		return;
	}

	// link_message: "Only send to followers" checks first; unknown = send anyway (fail open).
	if (rule.followersOnly) {
		let follows: boolean | null = null;
		try {
			follows = await client.isFollower({ token, igsid: recipientId });
		} catch (error) {
			if (
				error instanceof InstagramApiError &&
				(error.authFailed || error.rateLimited)
			) {
				throw error;
			}
		}
		if (follows === false) {
			await db.insert(sendJobs).values({
				id: newId("job"),
				igAccountId: account.id,
				replyEventId: event.id,
				kind: "follow_prompt",
				recipientId,
				runAfter: now,
			});
			return;
		}
		if (follows === null) {
			console.warn(`follow check unknown for event ${event.id}`);
			await db
				.update(replyEvents)
				.set({ reason: "follow_check_unknown" })
				.where(eq(replyEvents.id, event.id));
		}
	}
	await client.sendMessage({
		token,
		igUserId: account.igUserId,
		recipientId,
		message: linkDm(),
	});
};

const handleError = async (
	job: SelectSendJob,
	error: unknown,
	now: Date,
): Promise<keyof TickResult> => {
	const isDm = DM_KINDS.has(job.kind);
	const detail =
		error instanceof InstagramApiError
			? error.message
			: error instanceof Error
				? error.name
				: "failed";
	if (error instanceof InstagramApiError && error.authFailed) {
		await db
			.update(igAccounts)
			.set({ status: "needs_reconnect" })
			.where(eq(igAccounts.id, job.igAccountId));
		if (job.kind === "private_reply") {
			await failEvent(job.replyEventId, "connection_expired");
		}
		await finish(job.id);
		return "failed";
	}
	const attempts = job.attempts + 1;
	if (error instanceof InstagramApiError && error.rateLimited) {
		await db
			.update(sendJobs)
			.set({
				attempts,
				lastError: detail,
				lockedAt: null,
				runAfter: new Date(now.getTime() + backoffMs(attempts)),
			})
			.where(eq(sendJobs.id, job.id));
		if (job.kind === "private_reply") {
			await db
				.update(replyEvents)
				.set({ reason: "rate_limited_retrying" })
				.where(eq(replyEvents.id, job.replyEventId));
		}
		return "retried";
	}
	if (attempts >= MAX_ATTEMPTS) {
		if (isDm) await failEvent(job.replyEventId, "instagram_error");
		await finish(job.id);
		console.warn(`send job ${job.kind} ${job.id} failed: ${detail}`);
		return "failed";
	}
	await db
		.update(sendJobs)
		.set({
			attempts,
			lastError: detail,
			lockedAt: null,
			runAfter: new Date(now.getTime() + backoffMs(attempts)),
		})
		.where(eq(sendJobs.id, job.id));
	return "retried";
};

/** One worker pass over the due jobs. `now` is injectable so tests drive a fake clock. */
export const runSendTick = async (
	options: WorkerOptions,
): Promise<TickResult> => {
	const now = options.now ?? new Date();
	const perHour = options.perHour ?? DEFAULT_PER_HOUR;
	const tokenKey = options.tokenKey ?? getTokenKey();
	const result: TickResult = { sent: 0, deferred: 0, retried: 0, failed: 0 };
	if (!tokenKey) return result;
	const jobs = await claimJobs(now, options.batch ?? 20);
	const deferredByAccount = new Map<string, number>();

	for (const job of jobs) {
		const ctx = await loadJobContext(job);
		if (!ctx) {
			await finish(job.id);
			continue;
		}
		if (ctx.account.status !== "connected") {
			if (job.kind === "private_reply") {
				await failEvent(job.replyEventId, "connection_expired");
			}
			await finish(job.id);
			result.failed += 1;
			continue;
		}
		if (job.kind === "private_reply") {
			const created = (
				ctx.event.commentCreatedAt ?? ctx.event.receivedAt
			).getTime();
			if (now.getTime() - created >= HELD_DAYS * DAY_MS) {
				await db
					.update(replyEvents)
					.set({ status: "expired" })
					.where(eq(replyEvents.id, job.replyEventId));
				await finish(job.id);
				result.failed += 1;
				continue;
			}
		}
		if (DM_KINDS.has(job.kind)) {
			const ahead = deferredByAccount.get(job.igAccountId) ?? 0;
			const wait = await takeSendToken(job.igAccountId, now, perHour, ahead);
			if (wait) {
				deferredByAccount.set(job.igAccountId, ahead + 1);
				await db
					.update(sendJobs)
					.set({ runAfter: wait, lockedAt: null })
					.where(eq(sendJobs.id, job.id));
				result.deferred += 1;
				continue;
			}
		}
		try {
			const token = decryptToken(ctx.account.accessTokenEnc, tokenKey);
			await send(job, ctx, options.client, token, now);
			await finish(job.id);
			result.sent += 1;
		} catch (error) {
			result[await handleError(job, error, now)] += 1;
		}
	}
	return result;
};

/** Starts the 1 s worker loop (one pass at a time). Returns a stop function. */
export const startSendWorker = (
	onError: (error: unknown) => void = console.warn,
	client: GraphClient = instagramGraphClient({
		graphApiVersion: process.env.META_GRAPH_API_VERSION ?? "v24.0",
	}),
) => {
	let running = false;
	const timer = setInterval(() => {
		if (running) return;
		running = true;
		runSendTick({ client })
			.catch(onError)
			.finally(() => {
				running = false;
			});
	}, 1000);
	return () => clearInterval(timer);
};
