import { handleRequest } from "./app";
import { prepareDatabase } from "./db/migrations";

try {
	await prepareDatabase();
	console.log("Database schema is ready.");
} catch (error) {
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
});

console.log(
	`CommentVia API running on http://${server.hostname}:${server.port}`,
);
