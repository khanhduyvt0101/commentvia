/** `account.get`, `plan.get` and the public `pricing.foundingSeats`. */
import { plans } from "@commentvia/util";
import { sql } from "drizzle-orm";
import { notFound } from "./app-errors";
import { loadBillingState } from "./billing";
import { listConnections } from "./connections";
import { db } from "./db/client";
import { loadEntitlements } from "./engine";
import { loadFoundingSeats, loadMonthUsage } from "./entitlements";

type UserRow = {
	id: string;
	name: string;
	email: string;
	image: string | null;
};

export const getAccount = async (userId: string) => {
	const now = new Date();
	const [users, connections, entitlements] = await Promise.all([
		// better-auth's own table (created by its migrator).
		db.execute<UserRow>(
			sql`select id, name, email, image from "user" where id = ${userId}`,
		),
		listConnections(userId),
		loadEntitlements(userId, now),
	]);
	const user = users.rows[0];
	if (!user) {
		throw notFound("User");
	}
	return {
		user: {
			id: user.id,
			name: user.name,
			email: user.email,
			image: user.image ?? null,
		},
		accounts: connections.accounts,
		entitlements,
		usage: await loadMonthUsage(userId, entitlements.limits.dmsPerMonth, now),
	};
};

export const getPlan = async (userId: string) => {
	const now = new Date();
	const entitlements = await loadEntitlements(userId, now);
	const [foundingSeats, usage] = await Promise.all([
		loadFoundingSeats(),
		loadMonthUsage(userId, entitlements.limits.dmsPerMonth, now),
	]);
	return {
		entitlements,
		plans: plans.map((plan) => ({ ...plan })),
		foundingSeats,
		usage,
		billing: await loadBillingState(userId, foundingSeats.seatsLeft, now),
	};
};
