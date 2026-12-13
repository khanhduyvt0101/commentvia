import { sql } from "drizzle-orm";
import { db } from "./db/client";

/**
 * Kit health contract (`/healthz`): 200 with the database check when Postgres answers, 503 when it does not.
 * `release` is the image's git commit (APP_RELEASE build arg of the release script; "dev" elsewhere).
 */
export async function healthzResponse(): Promise<Response> {
	const body = {
		product: "commentvia",
		env:
			process.env.APP_ENV ??
			(process.env.NODE_ENV === "production" ? "production" : "development"),
		release: process.env.APP_RELEASE || "dev",
	};
	try {
		await db.execute(sql`select 1`);
		return Response.json({ ok: true, ...body, database: "ok" });
	} catch {
		return Response.json(
			{ ok: false, ...body, database: "unreachable" },
			{ status: 503 },
		);
	}
}
