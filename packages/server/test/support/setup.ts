/**
 * Test preload: every `bun test` run gets its own throwaway Postgres 17 cluster (kit rule: an own database per test
 * worker; production keeps Postgres, `.kit/customizations.md`). Set TEST_DATABASE_URL to use an existing empty
 * database instead. Binaries come from PG_BIN, Homebrew's postgresql@17 or PATH. The cluster is stopped and
 * deleted when the run exits. Env is pinned to local mode so a shell with production VITE_* values cannot leak in.
 */
import { afterAll } from "bun:test";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

for (const key of [
	"VITE_API_URL",
	"VITE_APP_URL",
	"VITE_WEBSITE_URL",
	"VITE_COMMENTVIA_LOCAL",
	"NEXT_PUBLIC_COMMENTVIA_LOCAL",
	"API_ORIGIN",
	"APP_ORIGIN",
	"WEBSITE_ORIGIN",
	"META_APP_ID",
	"META_APP_SECRET",
	"META_PAGE_ACCESS_TOKEN",
	"META_WEBHOOK_VERIFY_TOKEN",
	"META_REDIRECT_URI",
	"COMMENTVIA_TOKEN_KEY",
	"FACEBOOK_CLIENT_ID",
	"FACEBOOK_CLIENT_SECRET",
	"GOOGLE_CLIENT_ID",
	"GOOGLE_CLIENT_SECRET",
	"POLAR_ACCESS_TOKEN",
	"POLAR_WEBHOOK_SECRET",
	"POLAR_ENV",
	"POLAR_API_URL",
	"OWNER_EMAIL",
]) {
	delete process.env[key];
}
process.env.COMMENTVIA_LOCAL = "true";
process.env.BETTER_AUTH_SECRET =
	"test-only-secret-for-commentvia-api-tests-0123456789";

const pgBin = (name: string) => {
	for (const dir of [
		process.env.PG_BIN,
		"/opt/homebrew/opt/postgresql@17/bin",
		"/usr/local/opt/postgresql@17/bin",
		"/usr/lib/postgresql/17/bin",
	]) {
		if (dir && existsSync(join(dir, name))) {
			return join(dir, name);
		}
	}
	return name;
};

// Postgres refuses to start with an unset or invalid locale (macOS shells often have one).
const pgEnv = { ...process.env, LANG: "C", LC_ALL: "C" };

const run = (cmd: string[]) => {
	const result = Bun.spawnSync(cmd, {
		env: pgEnv,
		stdout: "pipe",
		stderr: "pipe",
	});
	if (result.exitCode !== 0) {
		throw new Error(
			`${cmd[0]} failed (${result.exitCode}): ${result.stderr.toString()}${result.stdout.toString()}`,
		);
	}
};

const freePort = () => {
	const server = Bun.listen({
		hostname: "127.0.0.1",
		port: 0,
		socket: { data() {} },
	});
	const { port } = server;
	server.stop(true);
	return port;
};

export const testDatabaseUrl = (() => {
	if (process.env.TEST_DATABASE_URL) {
		return process.env.TEST_DATABASE_URL;
	}
	const dir = mkdtempSync(join(tmpdir(), "commentvia-pg-"));
	const port = freePort();
	run([
		pgBin("initdb"),
		"-D",
		join(dir, "data"),
		"-U",
		"commentvia",
		"--auth=trust",
		"-E",
		"UTF8",
		"--no-locale",
		"--no-instructions",
	]);
	run([
		pgBin("pg_ctl"),
		"-D",
		join(dir, "data"),
		"-o",
		`-p ${port} -c unix_socket_directories='' -c listen_addresses=127.0.0.1 -c fsync=off`,
		"-l",
		join(dir, "postgres.log"),
		"-w",
		"start",
	]);
	let stopped = false;
	const stop = () => {
		if (stopped) {
			return;
		}
		stopped = true;
		Bun.spawnSync(
			[pgBin("pg_ctl"), "-D", join(dir, "data"), "-m", "immediate", "stop"],
			{ env: pgEnv },
		);
		rmSync(dir, { force: true, recursive: true });
	};
	// `afterAll` in a preload runs once after the last test file (bun test fires no `exit` event on a normal
	// end, which left clusters running); `exit` still covers an interrupted run.
	afterAll(stop);
	process.on("exit", stop);
	run([
		pgBin("createdb"),
		"-h",
		"127.0.0.1",
		"-p",
		String(port),
		"-U",
		"commentvia",
		"commentvia_test",
	]);
	return `postgres://commentvia@127.0.0.1:${port}/commentvia_test`;
})();

process.env.DATABASE_URL = testDatabaseUrl;

const { prepareDatabase } = await import("../../src/db/migrations");
await prepareDatabase();
