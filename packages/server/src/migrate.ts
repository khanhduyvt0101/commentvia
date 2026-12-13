import { databaseUrl, prepareDatabase } from "./db/migrations";

await prepareDatabase();

// Never print the URL itself: it holds the database password.
const target = new URL(databaseUrl);
console.log(
	`Database schema is ready at ${target.hostname}:${target.port || 5432}${target.pathname}`,
);
