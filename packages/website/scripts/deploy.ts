/**
 * `bun run deploy:production [--dry-run]` = `bun scripts/deploy.ts production [--dry-run] [--all]
 *   [--observe <seconds>] [--max-errors <n>] [--canary <percent>] [--allow-dirty]`
 * The target is the first argument and has no default; previews go through `bun run preview <slot>`.
 *
 * Production release of the two Cloudflare Workers with a gradual rollout: the website `commentvia-web`
 * (commentvia.com + www) and the signed-in app `commentvia-app` (app.commentvia.com, static assets). The kit's web pack
 * script cut down to these two Workers: the API runs on the owner's Mac mini (`bun run release:api` in
 * packages/server; `.kit/customizations.md`), so there is no D1, migration or restore point here.
 *   Plan. Each Worker's health (`/healthz`, `/healthz.json`) names the release it serves; `git diff <release>..HEAD`
 *      over its inputs decides whether it is deployed (`changedUnits`, `kit/core/rollout`). `--all` deploys both.
 *   0. Build with the production origins, then `scripts/verify-prod-build.ts` (no dev origin, prod URLs present).
 *   1-3 in `kit/core/rollout`: `wrangler versions upload` (no traffic), the new version takes `--canary` percent
 *      (default 10), is polled until healthy (pinned with a version override), observed for `--observe` seconds
 *      (default 45; health only, no watch error check yet), then promoted to 100 percent or
 *      all traffic goes back to the previous version (exit 5).
 * After the rollout: smoke test, sitemap to search engines, tag `deploy-<stamp>`.
 *
 * `--dry-run` prints every step and wrangler command without touching Cloudflare or git tags.
 * Exit codes: 0 deployed (or nothing changed), 1 precondition or tool failure, 5 rolled back or smoke failed.
 */

import { hostsFor, type Target } from "@commentvia/util/hosts";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
	changedUnits,
	type RolloutOptions,
	rolloutParallel,
} from "@kit/rollout";
import { deployTarget } from "@kit/watch/kit/config";
import { prodBuildEnv, prodWatchEnv } from "./lib/build-env.ts";
import { type Cf, type Worker, workersDriver } from "./lib/cloudflare.ts";
import { checkHealth, deployedRelease, waitForEdge } from "./lib/health.ts";
import { flag, gitRelease, option, run, runAsync, step } from "./lib/run.ts";
import { writeWorkerConfig } from "./lib/worker-config.ts";

if (!deployTarget(process.argv.slice(2), ["production"])) {
	console.error(
		"usage: bun scripts/deploy.ts production [--dry-run] [--all] (the target is required; previews: bun run preview <slot>)",
	);
	process.exit(1);
}
const cf: Cf = { dryRun: flag("dry-run") };
const maxErrors = Number(option("max-errors") ?? 3);
const canary = Math.min(50, Math.max(1, Number(option("canary") ?? 10)));
const observeS = Number(option("observe") ?? 45);
const target: Target = { kind: "production" };
const hosts = hostsFor(target);
const websiteDir = join(import.meta.dir, "..");
const clientDir = join(websiteDir, "../client");
const repoRoot = join(websiteDir, "../..");
const started = Date.now();

function fail(message: string, code = 1): never {
	console.error(message);
	process.exit(code);
}

if (!cf.dryRun && !flag("allow-dirty")) {
	const branch = run(["git", "rev-parse", "--abbrev-ref", "HEAD"], {
		cwd: repoRoot,
	}).stdout.trim();
	if (branch !== "main") fail(`Deploy only from main (on ${branch}).`);
	if (run(["git", "status", "--porcelain"], { cwd: repoRoot }).stdout.trim())
		fail("Working tree is not clean.");
}
const release = gitRelease();
const stamp = new Date()
	.toISOString()
	.replace(/[-:]/g, "")
	.replace(/\.\d+Z$/, "Z");

type Kind = "website" | "app";
const healthUrls: Record<Kind, string> = {
	website: `${hosts.website}/healthz`,
	app: `${hosts.app}/healthz.json`,
};
const dirs: Record<Kind, string> = { website: websiteDir, app: clientDir };

// ---- plan: did a Worker's inputs change since the release it serves? Tests never change a build.
step(`Plan release ${release}${flag("all") ? " (--all)" : ""}`);
const plan = changedUnits({
	units: [
		{
			name: "website",
			paths: ["packages/website"],
			deployed: await deployedRelease(healthUrls.website),
		},
		{
			name: "app",
			paths: ["packages/client", "packages/api-client", "packages/contract"],
			deployed: await deployedRelease(healthUrls.app),
		},
	],
	shared: [
		"packages/util",
		"bun.lock",
		"package.json",
		"patches",
		"scripts/verify-prod-build.ts",
		// Kit modules bundled into both builds (support chat, watch); a kit update must redeploy them.
		"kit/core",
	],
	ignore: ["packages/website/test", "packages/client/test"],
	all: flag("all"),
	diff: (base, head) => {
		const ancestor = run(["git", "merge-base", "--is-ancestor", base, head], {
			cwd: repoRoot,
			allowFailure: true,
		});
		if (!ancestor.ok) return null;
		const out = run(["git", "diff", "--name-only", `${base}..${head}`], {
			cwd: repoRoot,
			allowFailure: true,
		});
		return out.ok ? out.stdout.split("\n").filter(Boolean) : null;
	},
});
for (const unit of plan)
	console.log(
		`  ${unit.name}: ${unit.changed ? "DEPLOY" : "keep"} (${unit.reason})`,
	);
const deploys = new Set(
	plan.filter((u) => u.changed).map((u) => u.name as Kind),
);
if (!deploys.size) {
	console.log(
		"\nNothing to deploy: no website or app input changed since the live release (--all deploys anyway).",
	);
	process.exit(0);
}

// ---- 0. build with the production origins, then check the bundles
step(`Build ${[...deploys].join(" and ")} (release ${release})`);
// Kit watch (self-hosted telemetry) goes into production builds only; a missing host or key stops the release.
let watchEnv: Record<string, string> = {};
try {
	watchEnv = prodWatchEnv(release);
} catch (error) {
	if (!cf.dryRun) fail(String(error));
	console.log(`  [dry-run] ${error}`);
}
const env = { ...prodBuildEnv, ...watchEnv, APP_RELEASE: release };
if (cf.dryRun)
	for (const kind of deploys)
		console.log(
			`  [dry-run] bun run build in ${dirs[kind]} (production origins)`,
		);
else {
	await Promise.all(
		[...deploys].map((kind) =>
			runAsync(["bun", "run", "build"], { cwd: dirs[kind], env }),
		),
	);
	const only =
		deploys.size === 2 ? [] : [deploys.has("website") ? "--website" : "--app"];
	run(["bun", "scripts/verify-prod-build.ts", ...only], { cwd: repoRoot, env });
}
const workers: Partial<Record<Kind, Worker>> = {};
for (const kind of deploys)
	workers[kind] = cf.dryRun
		? {
				cwd: dirs[kind],
				config: "wrangler.production.gen.json",
				name: kind === "website" ? "commentvia-web" : "commentvia-app",
			}
		: writeWorkerConfig(dirs[kind], kind, target, release);

const deployLog = join(repoRoot, ".kit/deploys", `${stamp}.json`);
const record: Record<string, unknown> = {
	release,
	workers: Object.fromEntries([...deploys].map((k) => [k, release])),
};
const writeRecord = () => {
	if (cf.dryRun) return;
	mkdirSync(join(repoRoot, ".kit/deploys"), { recursive: true });
	writeFileSync(
		deployLog,
		`${JSON.stringify({ ...record, seconds: Math.round((Date.now() - started) / 1000) }, null, 2)}\n`,
	);
};
writeRecord();

// ---- 1-3. gradual rollout of both Workers side by side (kit/core/rollout: canary, pinned health, rollback)
const units: RolloutOptions[] = [...deploys].map((kind) => {
	const worker = workers[kind] as Worker;
	const url = healthUrls[kind];
	return {
		name: worker.name,
		release,
		driver: workersDriver(cf, worker, release, async () => {
			if (!(await waitForEdge(url)))
				throw new Error(
					`${url}: no DNS record or certificate after 10 minutes`,
				);
		}),
		health: (version) =>
			checkHealth(url, version ? { version, worker: worker.name } : {}),
		stages: [canary, 100],
		observeMs: observeS * 1000,
		maxErrors,
		dryRun: cf.dryRun,
	};
});
step(
	`Roll out ${units.map((u) => u.name).join(", ")} (canary ${canary}%, observe ${observeS} s, health only)`,
);
const rolled = await rolloutParallel(units, {});
for (const r of rolled.results) {
	console.log(
		`  ${r.name}: ${r.result.outcome}${r.reverted ? `, reverted ${r.reverted}` : ""} (${r.result.detail})`,
	);
	if (r.result.rollbackFailed || r.reverted === "failed")
		console.error(
			`ROLLBACK FAILED for ${r.name}: run \`wrangler rollback ${r.result.previous} --name ${r.name}\` now.`,
		);
}
if (!rolled.ok) fail(`Release ${release} rolled back: ${rolled.failure}`, 5);

if (cf.dryRun) {
	console.log(
		`\nDry run: nothing was deployed. Would smoke test ${hosts.website} and ${hosts.app}, then tag deploy-${stamp}.`,
	);
	process.exit(0);
}
step("Smoke test");
const smoke = run(["bun", "scripts/smoke.ts", "production"], {
	cwd: websiteDir,
	allowFailure: true,
});
console.log(smoke.stdout.trim());
if (!smoke.ok)
	fail(
		"Smoke test failed after promotion: investigate now (rollback: wrangler rollback --name <worker>).",
		5,
	);
step("Submit sitemap to search engines");
const submit = run(
	[
		"bun",
		"kit/core/autopilot/scripts/search.ts",
		"submit",
		"--site",
		hosts.website,
	],
	{
		cwd: repoRoot,
		allowFailure: true,
	},
);
console.log(submit.stdout.trim());
run(["git", "tag", "-f", `deploy-${stamp}`], {
	cwd: repoRoot,
	allowFailure: true,
});
run(["git", "push", "-f", "origin", `deploy-${stamp}`], {
	cwd: repoRoot,
	allowFailure: true,
});
writeRecord();
console.log(
	`\nDeployed ${release} to production (${[...deploys].join(", ")}) in ${Math.round((Date.now() - started) / 1000)} s.`,
);
