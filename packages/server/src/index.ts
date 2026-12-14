import { handleRequest } from "./app";
import { prepareDatabase } from "./db/migrations";
import { startNightlyJob } from "./housekeeping";
import { captureHandled, startTelemetry } from "./telemetry";
import { startTokenRefreshJob } from "./token-refresh";
import { startSendWorker } from "./worker";

startTelemetry();

try {
	await prepareDatabase();
	console.log("Database schema is ready.");
} catch (error) {
	captureHandled(error, { where: "prepare_database" });
	console.warn(
		"Database setup was skipped. Start Postgres with `docker compose up -d postgres`, run `bun --filter @commentvia/server db:migrate`, and restart the API.",
	);
	console.warn(error);
}

// HOST: the production launchd job binds loopback only (the Cloudflare Tunnel is the public entry); Bun's default
// (all interfaces) stays for local development.
const server = Bun.serve({
	hostname: process.env.HOST || undefined,
	port: Number(process.env.PORT ?? 41412),
	fetch: handleRequest,
	// The one capture point for errors that escape a request (tracking.md rule 7); the answer stays a plain 500.
	error(error) {
		captureHandled(error, { where: "request" });
		console.error(error);
		return new Response("Internal Server Error", { status: 500 });
	},
});

// Daily: refresh Instagram tokens that expire within 10 days (no-op while the connection is not configured).
startTokenRefreshJob((error) =>
	captureHandled(error, { where: "token_refresh" }),
);

// Every second: send due DMs and public replies from `send_jobs` (paced per account; no-op without a token key).
startSendWorker((error) => captureHandled(error, { where: "send_worker" }));

// Nightly: expire held comments older than 7 days, purge Trail rows past 90 days.
startNightlyJob((error) => captureHandled(error, { where: "nightly" }));

console.log(
	`CommentVia API running on http://${server.hostname}:${server.port}`,
);
