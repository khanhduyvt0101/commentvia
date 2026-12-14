/**
 * One-off at billing launch (pricing.md §4, build-plan T8): every existing account without a paid plan gets
 * complimentary Pro for 12 months (`comp_until = now + 12 months`) and keeps the founding price right after it.
 * Accounts that already have a comp, a paid plan or plan `owner` are left alone, so a second run changes nothing.
 * `--owner <email>` also marks that account as plan `owner` (always Pro, no comp). Prints counts only.
 *
 *   DATABASE_URL=... bun packages/server/scripts/comp-invited.ts [--dry-run] [--owner <email>]
 *
 * The owner runs it on production right before sign-up opens; never from an agent.
 */
import { and, eq, isNull, sql } from "drizzle-orm";
import { db, pgPool } from "../src/db/client";
import { subscriptions } from "../src/db/schema";

export const COMP_MONTHS = 12;

export const compUntilFrom = (now: Date) => {
	const until = new Date(now);
	until.setUTCMonth(until.getUTCMonth() + COMP_MONTHS);
	return until;
};

export type CompResult = {
	users: number;
	comped: number;
	skipped: number;
	owner: "set" | "not_found" | "not_requested";
	dryRun: boolean;
};

export const compInvited = async (options: {
	dryRun: boolean;
	ownerEmail?: string;
	now?: Date;
}): Promise<CompResult> => {
	const now = options.now ?? new Date();
	const until = compUntilFrom(now);
	return db.transaction(async (tx) => {
		let owner: CompResult["owner"] = "not_requested";
		if (options.ownerEmail) {
			const found = await tx.execute<{ id: string }>(
				sql`select id from "user" where lower(email) = ${options.ownerEmail.trim().toLowerCase()}`,
			);
			const ownerId = found.rows[0]?.id;
			owner = ownerId ? "set" : "not_found";
			if (ownerId && !options.dryRun) {
				await tx
					.insert(subscriptions)
					.values({ userId: ownerId, plan: "owner" })
					.onConflictDoUpdate({
						target: subscriptions.userId,
						set: { plan: "owner", compUntil: null },
					});
			}
		}
		const users = await tx.execute<{ id: string; plan: string | null }>(
			sql`select u.id, s.plan from "user" u left join subscriptions s on s.user_id = u.id
				where s.user_id is null or (s.plan = 'free' and s.comp_until is null)`,
		);
		const [total] = (
			await tx.execute<{ n: number }>(
				sql`select count(*)::int as n from "user"`,
			)
		).rows;
		const targets = users.rows.map((row) => row.id);
		if (!options.dryRun) {
			for (const userId of targets) {
				await tx
					.insert(subscriptions)
					.values({ userId, compUntil: until })
					.onConflictDoNothing();
				await tx
					.update(subscriptions)
					.set({ compUntil: until })
					.where(
						and(
							eq(subscriptions.userId, userId),
							eq(subscriptions.plan, "free"),
							isNull(subscriptions.compUntil),
						),
					);
			}
		}
		const userCount = Number(total?.n ?? 0);
		return {
			users: userCount,
			comped: targets.length,
			skipped: userCount - targets.length,
			owner,
			dryRun: options.dryRun,
		};
	});
};

if (import.meta.main) {
	const args = process.argv.slice(2);
	const ownerAt = args.indexOf("--owner");
	const ownerEmail = ownerAt >= 0 ? args[ownerAt + 1] : undefined;
	if (ownerAt >= 0 && !ownerEmail) {
		console.error("comp-invited: --owner needs an email");
		process.exit(64);
	}
	try {
		const result = await compInvited({
			dryRun: args.includes("--dry-run"),
			...(ownerEmail ? { ownerEmail } : {}),
		});
		console.log(
			`comp-invited${result.dryRun ? " (dry run)" : ""}: users ${result.users}, comped ${result.comped}, skipped ${result.skipped}, owner ${result.owner}`,
		);
	} catch (error) {
		console.error(
			`comp-invited: ${error instanceof Error ? error.message : String(error)}`,
		);
		process.exitCode = 1;
	} finally {
		await pgPool.end();
	}
}
