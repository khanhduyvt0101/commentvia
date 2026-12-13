import { fileURLToPath } from "node:url";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { runAuthMigrations } from "../auth";
import { db } from "./client";
import { databaseUrl } from "./env";
import { seedDemoData } from "./seed";

// fileURLToPath, not URL.pathname: the production release lives under "Application Support" and pathname keeps "%20".
export const migrationsFolder = fileURLToPath(
	new URL("../../drizzle", import.meta.url),
);

export async function prepareDatabase() {
	await runAuthMigrations();
	await migrate(db, { migrationsFolder });
	await seedDemoData();
}

export { databaseUrl };
