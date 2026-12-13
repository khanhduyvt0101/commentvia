/**
 * `bun run release:api [--dry-run] [--allow-dirty] | --rollback`: production release of the API on the owner's Mac
 * mini (no Docker, no remote host; `.kit/customizations.md`). From a clean `main`:
 *   1. `kit gate deploy` must pass on this tree.
 *   2. `scripts/prepare-api-bundle.ts` -> `packages/server/dist/bundle`, copied to
 *      `~/Library/Application Support/commentvia-api/releases/<sha>@<stamp>`, then `bun install --frozen-lockfile
 *      --production` there.
 *   3. Migrations: `host/run-api.sh migrate <release>` (Better Auth migrator + Drizzle `drizzle/`, secrets from the
 *      login Keychain). A release with a new migration needs the owner's OK and a backup first (`pg_dump`, AGENTS.md).
 *   4. `current` -> the new release, `previous` -> the one it replaces; the LaunchAgent `com.commentvia.api` is
 *      (re)written from `host/com.commentvia.api.plist` and restarted (`launchctl kickstart -k`).
 *   5. http://127.0.0.1:41412/healthz must report the sha within 60 s, else `current` goes back to `previous`
 *      (exit 5); then https://api.commentvia.com/healthz (through the Cloudflare Tunnel) within 60 s.
 *   6. Releases other than `current` and `previous` are deleted.
 * `--rollback` swaps `current` and `previous` and restarts. `--dry-run` builds the bundle and prints the rest.
 */
import { existsSync, mkdirSync, readlinkSync, rmSync } from "node:fs";
import {
	cp,
	readdir,
	readFile,
	rename,
	symlink,
	writeFile,
} from "node:fs/promises";
import { homedir, userInfo } from "node:os";
import { basename, join } from "node:path";

const args = new Set(process.argv.slice(2));
const dryRun = args.has("--dry-run");
const serverDir = join(import.meta.dir, "..");
const repoRoot = join(serverDir, "../..");
const label = "com.commentvia.api";
const home =
	process.env.COMMENTVIA_HOME ??
	join(homedir(), "Library/Application Support/commentvia-api");
const releasesDir = join(home, "releases");
const currentLink = join(home, "current");
const previousLink = join(home, "previous");
const plistPath = join(homedir(), "Library/LaunchAgents", `${label}.plist`);
const logDir = join(homedir(), "Library/Logs/commentvia");
const localHealth = "http://127.0.0.1:41412/healthz";
const publicHealth = "https://api.commentvia.com/healthz";
const domain = `gui/${userInfo().uid}`;
const bun = process.execPath;

const sh = (cmd: string[], cwd = repoRoot) => {
	const result = Bun.spawnSync(cmd, { cwd, stdout: "pipe", stderr: "pipe" });
	return {
		ok: result.exitCode === 0,
		out: `${result.stdout}${result.stderr}`.trim(),
	};
};
const run = (cmd: string[], cwd = repoRoot) =>
	Bun.spawnSync(cmd, { cwd, stdout: "inherit", stderr: "inherit" }).exitCode ===
	0;
const fail = (message: string, code = 1): never => {
	console.error(message);
	process.exit(code);
};
const linkTarget = (link: string) => {
	try {
		return readlinkSync(link);
	} catch {
		return undefined;
	}
};
const setLink = async (link: string, target: string) => {
	const tmp = `${link}.tmp`;
	rmSync(tmp, { force: true });
	await symlink(target, tmp);
	await rename(tmp, link);
};

async function restart() {
	mkdirSync(logDir, { recursive: true });
	const template = await readFile(
		join(serverDir, "host", `${label}.plist`),
		"utf8",
	);
	const plist = template
		.replaceAll("{{HOME}}", homedir())
		.replaceAll("{{BUN}}", bun);
	const changed =
		!existsSync(plistPath) || (await readFile(plistPath, "utf8")) !== plist;
	if (changed) {
		await writeFile(plistPath, plist);
	}
	const loaded = sh(["launchctl", "print", `${domain}/${label}`]).ok;
	if (loaded && !changed) {
		if (!sh(["launchctl", "kickstart", "-k", `${domain}/${label}`]).ok) {
			fail(`launchctl kickstart ${label} failed.`);
		}
		return;
	}
	if (loaded) {
		sh(["launchctl", "bootout", `${domain}/${label}`]);
	}
	for (let attempt = 0; attempt < 10; attempt++) {
		if (sh(["launchctl", "bootstrap", domain, plistPath]).ok) {
			sh(["launchctl", "enable", `${domain}/${label}`]);
			return;
		}
		await Bun.sleep(1000);
	}
	fail(`launchctl bootstrap ${plistPath} failed.`);
}

async function waitFor(url: string, release: string, seconds: number) {
	const deadline = Date.now() + seconds * 1000;
	while (Date.now() < deadline) {
		const body = (await fetch(url, { signal: AbortSignal.timeout(5000) })
			.then((r) => (r.ok ? r.json() : null))
			.catch(() => null)) as { release?: string } | null;
		if (body?.release === release) {
			return true;
		}
		await Bun.sleep(2000);
	}
	return false;
}

const releaseOf = (dir: string) => basename(dir).split("@")[0] ?? "";

async function rollback(reason: string) {
	const previous = linkTarget(previousLink);
	if (!previous || !existsSync(previous)) {
		fail(`${reason} No previous release to roll back to.`, 5);
		return;
	}
	const current = linkTarget(currentLink);
	await setLink(currentLink, previous);
	if (current) {
		await setLink(previousLink, current);
	}
	await restart();
	const ok = await waitFor(localHealth, releaseOf(previous), 60);
	console.error(
		`${reason} Rolled back to ${basename(previous)} (${ok ? "healthy" : "NOT healthy: read ~/Library/Logs/commentvia/api.log"}).`,
	);
}

if (args.has("--rollback")) {
	await rollback("Rollback requested.");
	process.exit(0);
}

const sha = sh(["git", "rev-parse", "--short=7", "HEAD"]).out;
const dirty = Boolean(sh(["git", "status", "--porcelain"]).out);
if (!dryRun && !args.has("--allow-dirty")) {
	if (sh(["git", "rev-parse", "--abbrev-ref", "HEAD"]).out !== "main") {
		fail("Release only from main.");
	}
	if (dirty) {
		fail("Working tree is not clean.");
	}
}
const release = dirty ? `${sha}-dirty` : sha;
const stamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
const releaseDir = join(releasesDir, `${release}@${stamp}`);

console.log(`> Gate deploy (release ${release})`);
if (dryRun) {
	console.log("  [dry-run] bun run kit gate deploy --json");
} else if (
	!run([bun, "kit/core/cli/src/main.ts", "gate", "deploy", "--json"])
) {
	fail("gate deploy is not green.");
}

console.log("> Build the API bundle");
const built = sh([bun, "run", "build"], serverDir);
if (!built.ok) {
	fail(built.out);
}
if (dryRun) {
	for (const line of [
		`cp -R packages/server/dist/bundle ${releaseDir}; bun install --frozen-lockfile --production`,
		`host/run-api.sh migrate ${releaseDir}`,
		`current -> ${basename(releaseDir)}, previous -> ${linkTarget(currentLink) ?? "(none)"}`,
		`render ${plistPath}; launchctl bootstrap|kickstart -k ${domain}/${label}`,
		`poll ${localHealth} then ${publicHealth} for release ${release}`,
	]) {
		console.log(`  [dry-run] ${line}`);
	}
	process.exit(0);
}

console.log(`> Install ${releaseDir}`);
mkdirSync(releasesDir, { recursive: true });
await cp(join(serverDir, "dist/bundle"), releaseDir, { recursive: true });
if (!run([bun, "install", "--frozen-lockfile", "--production"], releaseDir)) {
	rmSync(releaseDir, { force: true, recursive: true });
	fail("bun install in the release failed.");
}

console.log("> Migrate the database");
const wrapper = join(releaseDir, "packages/server/host/run-api.sh");
if (!run(["/bin/bash", wrapper, "migrate", releaseDir])) {
	rmSync(releaseDir, { force: true, recursive: true });
	fail("Migration failed; nothing was switched.");
}

console.log(`> Switch and restart ${label}`);
const before = linkTarget(currentLink);
await setLink(currentLink, releaseDir);
if (before && before !== releaseDir) {
	await setLink(previousLink, before);
}
await restart();

console.log(`> Wait for ${localHealth}`);
if (!(await waitFor(localHealth, release, 60))) {
	await rollback(`${release} did not answer ${localHealth} within 60 s.`);
	process.exit(5);
}
console.log(`> Wait for ${publicHealth}`);
if (!(await waitFor(publicHealth, release, 60))) {
	fail(
		`${release} runs locally but ${publicHealth} does not report it: check the tunnel job (infra/macmini-tunnel).`,
		5,
	);
}

const keep = new Set(
	[linkTarget(currentLink), linkTarget(previousLink)].map(
		(target) => target && basename(target),
	),
);
for (const entry of await readdir(releasesDir)) {
	if (!keep.has(entry)) {
		rmSync(join(releasesDir, entry), { force: true, recursive: true });
	}
}
console.log(
	`API ${release} is live (${basename(releaseDir)}). Rollback: bun run release:api --rollback`,
);
