import { expect, test } from "bun:test";
import { count } from "drizzle-orm";
import { db } from "../src/db/client";
import { prepareDatabase } from "../src/db/migrations";
import { getDashboardPayload } from "../src/db/queries";
import { activityDaily, keywordRules, replyEvents } from "../src/db/schema";

// Data honesty: production never shows invented numbers. Demo rows are a development seed only, a production start
// removes any left by older releases, and the dashboard never reports an invented change.
const counts = async () => {
	const [rules] = await db.select({ value: count() }).from(keywordRules);
	const [replies] = await db.select({ value: count() }).from(replyEvents);
	const [activity] = await db.select({ value: count() }).from(activityDaily);
	return {
		rules: rules?.value ?? 0,
		replies: replies?.value ?? 0,
		activity: activity?.value ?? 0,
	};
};

test("a production start removes the demo seed and never re-seeds", async () => {
	const previous = process.env.APP_ENV;
	try {
		await prepareDatabase();
		expect((await counts()).rules).toBeGreaterThan(0);

		process.env.APP_ENV = "production";
		await prepareDatabase();
		expect(await counts()).toEqual({ rules: 0, replies: 0, activity: 0 });
		await prepareDatabase();
		expect(await counts()).toEqual({ rules: 0, replies: 0, activity: 0 });
	} finally {
		if (previous === undefined) {
			delete process.env.APP_ENV;
		} else {
			process.env.APP_ENV = previous;
		}
		await prepareDatabase();
	}
	expect((await counts()).rules).toBeGreaterThan(0);
});

test("dashboard metrics carry no invented change", async () => {
	const payload = await getDashboardPayload("no-such-user", "7d");
	for (const metric of payload.metrics) {
		expect(metric.change).not.toMatch(/%|pts/);
	}
});
