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

const server = Bun.serve({
	port: Number(process.env.PORT ?? 41412),
	fetch: handleRequest,
});

console.log(`CommentVia API running on http://localhost:${server.port}`);
