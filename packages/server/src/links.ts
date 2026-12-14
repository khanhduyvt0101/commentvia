/**
 * Tracked DM links (`GET /l/:code`): 302 to the rule's link and record the first open (opened_at, status `opened`,
 * rule clicks + 1). Unknown codes and non-web links answer 404 (never an open redirect).
 */
import { eq } from "drizzle-orm";
import { db } from "./db/client";
import { keywordRules, replyEvents } from "./db/schema";
import { markOpened } from "./engine";

const CODE = /^[A-Za-z0-9_-]{6,32}$/;

export const handleLinkTap = async (
	code: string,
	now = new Date(),
): Promise<Response> => {
	if (!CODE.test(code)) {
		return new Response("Not found", { status: 404 });
	}
	const [row] = await db
		.select({ eventId: replyEvents.id, link: keywordRules.dmLink })
		.from(replyEvents)
		.innerJoin(keywordRules, eq(replyEvents.ruleId, keywordRules.id))
		.where(eq(replyEvents.linkCode, code));
	if (!(row && /^https?:\/\//i.test(row.link))) {
		return new Response("Not found", { status: 404 });
	}
	await db.transaction((tx) => markOpened(tx, row.eventId, now));
	return new Response(null, {
		status: 302,
		headers: { Location: row.link, "Cache-Control": "no-store" },
	});
};
