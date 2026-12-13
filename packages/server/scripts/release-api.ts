/**
 * `bun run release:api [--dry-run] [--allow-dirty]`: production release of the API, the way the removed GitHub
 * workflow did it (owner rule: no GitHub Actions; releases run from the owner's machine):
 *   1. `scripts/prepare-docker-image.ts` -> Docker context `packages/server/dist/commentvia-api_<version>_docker.tar.gz`
 *   2. build it for linux/arm64 and push `ghcr.io/khanhduyvt0101/commentvia-api:<version>` (+ `:<git sha>`), with the
 *      git sha as APP_RELEASE (reported by `/healthz`)
 *   3. trigger the Dokploy application deploy (`DOKPLOY_API_KEY`, `COMMENTVIA_API_DOKPLOY_APP_ID`; endpoint
 *      `DOKPLOY_URL`, default the Dokploy cloud endpoint the workflow used)
 *   4. poll https://api.commentvia.com/healthz until it reports this release (at most 5 minutes)
 * Needs Docker with buildx and a GHCR login on this machine. Migrations: the API applies its Drizzle migrations at
 * start (`src/db/migrations.ts`); a release with a new migration needs the owner's OK and a database backup first.
 * `--dry-run` prepares the context and prints the remaining commands without building, pushing or deploying.
 */
import { join } from "node:path";

const args = new Set(process.argv.slice(2));
const dryRun = args.has("--dry-run");
const serverDir = join(import.meta.dir, "..");
const repoRoot = join(serverDir, "../..");
const image = "ghcr.io/khanhduyvt0101/commentvia-api";
const healthUrl = "https://api.commentvia.com/healthz";

const sh = (cmd: string[], cwd = repoRoot) => {
	const result = Bun.spawnSync(cmd, { cwd, stdout: "pipe", stderr: "pipe" });
	return {
		ok: result.exitCode === 0,
		out: `${result.stdout}${result.stderr}`.trim(),
	};
};
const fail = (message: string): never => {
	console.error(message);
	process.exit(1);
};

const release = sh(["git", "rev-parse", "--short=7", "HEAD"]).out;
if (!dryRun && !args.has("--allow-dirty")) {
	if (sh(["git", "rev-parse", "--abbrev-ref", "HEAD"]).out !== "main") {
		fail("Release only from main.");
	}
	if (sh(["git", "status", "--porcelain"]).out) {
		fail("Working tree is not clean.");
	}
}
const { version } = (await Bun.file(
	join(serverDir, "package.json"),
).json()) as {
	version: string;
};

console.log(
	`> Prepare the Docker context (release ${release}, version ${version})`,
);
const prepared = sh(["bun", "scripts/prepare-docker-image.ts"]);
if (!prepared.ok) {
	fail(prepared.out);
}
const context = join(serverDir, "dist");
const tarball = join(context, `commentvia-api_${version}_docker.tar.gz`);

const build = [
	"docker",
	"buildx",
	"build",
	"--platform",
	"linux/arm64",
	"--provenance=false",
	"--sbom=false",
	"--build-arg",
	`APP_RELEASE=${release}`,
	...["SENTRY_DSN", "SENTRY_ENVIRONMENT"].flatMap((name) =>
		process.env[name] ? ["--build-arg", `${name}=${process.env[name]}`] : [],
	),
	"--label",
	"org.opencontainers.image.source=https://github.com/khanhduyvt0101/commentvia",
	"--label",
	`org.opencontainers.image.version=${version}`,
	"-t",
	`${image}:${version}`,
	"-t",
	`${image}:${release}`,
	"--push",
	join(context, "docker"),
];
const endpoint =
	process.env.DOKPLOY_URL ?? "https://app.dokploy.com/api/application.deploy";
if (dryRun) {
	console.log(`  context: ${tarball}`);
	console.log(`  [dry-run] tar -xzf ${tarball} -C ${context}`);
	console.log(`  [dry-run] ${build.join(" ")}`);
	console.log(
		`  [dry-run] POST ${endpoint} {"applicationId": $COMMENTVIA_API_DOKPLOY_APP_ID} (x-api-key: $DOKPLOY_API_KEY)`,
	);
	console.log(`  [dry-run] poll ${healthUrl} until release ${release}`);
	process.exit(0);
}

for (const name of ["DOKPLOY_API_KEY", "COMMENTVIA_API_DOKPLOY_APP_ID"]) {
	if (!process.env[name]) {
		fail(`${name} is not set.`);
	}
}
if (!sh(["docker", "buildx", "version"]).ok) {
	fail("Docker with buildx is required on this machine.");
}
console.log("> Build and push the arm64 image");
const untar = sh(["tar", "-xzf", tarball, "-C", context]);
if (!untar.ok) {
	fail(untar.out);
}
const pushed = Bun.spawnSync(build, {
	cwd: repoRoot,
	stdout: "inherit",
	stderr: "inherit",
});
if (pushed.exitCode !== 0) {
	fail("docker buildx build failed.");
}

console.log("> Trigger the Dokploy deploy");
const response = await fetch(endpoint, {
	method: "POST",
	headers: {
		accept: "application/json",
		"content-type": "application/json",
		"x-api-key": String(process.env.DOKPLOY_API_KEY),
	},
	body: JSON.stringify({
		applicationId: process.env.COMMENTVIA_API_DOKPLOY_APP_ID,
	}),
});
if (response.status !== 200) {
	fail(`Dokploy deploy failed (${response.status}).`);
}

console.log(`> Wait for ${healthUrl} to report ${release}`);
const deadline = Date.now() + 5 * 60_000;
while (Date.now() < deadline) {
	const body = (await fetch(healthUrl, { signal: AbortSignal.timeout(10_000) })
		.then((r) => (r.ok ? r.json() : null))
		.catch(() => null)) as { release?: string } | null;
	if (body?.release === release) {
		console.log(`API ${release} is live. Next: bun run verify:prod`);
		process.exit(0);
	}
	await Bun.sleep(5000);
}
fail(
	`The API did not report ${release} within 5 minutes: check Dokploy; roll back by redeploying the previous image tag there.`,
);
