import { fileURLToPath } from "node:url";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { runAuthMigrations } from "../auth";
import { db } from "./client";
import { databaseUrl } from "./env";
import { removeDemoData, seedDemoData } from "./seed";

// fileURLToPath, not URL.pathname: the production release lives under "Application Support" and pathname keeps "%20".
export const migrationsFolder = fileURLToPath(
	new URL("../../drizzle", import.meta.url),
);

export async function prepareDatabase() {
	await runAuthMigrations();
	await migrate(db, { migrationsFolder });
	// Demo rows are for local development only: production must never show invented numbers to users.
	if (process.env.APP_ENV === "production") {
		await removeDemoData();
		return;
	}
	await seedDemoData();
}

export { databaseUrl };
