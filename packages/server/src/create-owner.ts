/**
 * Creates an invited email/password account on the host: production email sign-up over HTTP is closed (`src/auth.ts`).
 * Run on the Mac mini: `run-api.sh create-owner` (asks for email, name and password; the password never reaches a
 * command line). Reads three lines from stdin: email, name, password.
 */
import { createAccountOnHost } from "./auth";
import { pgPool } from "./db/client";

const [email = "", name = "", password = ""] = (await Bun.stdin.text())
	.split(/\r?\n/)
	.map((line) => line.trim());

if (!(email && name && password)) {
	console.error("create-owner: email, name and password are required");
	process.exit(64);
}

try {
	const result = await createAccountOnHost({ email, name, password });
	console.log(`create-owner: account created (user id ${result.user.id})`);
} catch (error) {
	const message = error instanceof Error ? error.message : String(error);
	console.error(`create-owner: ${message}`);
	process.exitCode = 1;
} finally {
	await pgPool.end();
}
