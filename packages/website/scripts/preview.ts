/**
 * `bun run preview <slot> [--dry-run] [--workers-dev <account-subdomain>]`: builds the website and the signed-in app
 * with the production origins, checks the bundles (`scripts/verify-prod-build.ts`), deploys `commentvia-web-<slot>` and
 * `commentvia-app-<slot>`, then smoke tests them. Default hosts: `https://<slot>.commentvia.com` and
 * `https://<slot>-app.commentvia.com` (custom domains: the first deploy of a slot creates DNS records).
 * `--workers-dev <subdomain>`: no custom domain, `https://commentvia-web-<slot>.<subdomain>.workers.dev` (no DNS change).
 * Previews take all traffic at once and are noindex. The API is never deployed from here: it runs on the owner's
 * Mac mini (`packages/server`, `bun run release:api`), and a preview app calls the production API (whose CORS refuses it).
 */

import { isSlot, type Target } from "@commentvia/util/hosts";
import { join } from "node:path";
import { prodBuildEnv } from "./lib/build-env.ts";
import { type Cf, deployAll } from "./lib/cloudflare.ts";
import { waitForDns } from "./lib/health.ts";
import { flag, gitRelease, option, run, step } from "./lib/run.ts";
import { writeWorkerConfig } from "./lib/worker-config.ts";

const args = process.argv.slice(2);
const slot =
	args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--workers-dev") ??
	"";
if (!isSlot(slot)) {
	console.error(
		"usage: bun run preview <slot> [--dry-run] [--workers-dev <account-subdomain>]   (slot: lowercase letters, digits, dashes)",
	);
	process.exit(1);
}
const cf: Cf = { dryRun: flag("dry-run") };
const workersDev = option("workers-dev");
const target: Target = { kind: "preview", slot };
const release = gitRelease();
const websiteDir = join(import.meta.dir, "..");
const clientDir = join(websiteDir, "../client");
const repoRoot = join(websiteDir, "../..");

step(`Build the website and the app (release ${release})`);
const env = { ...prodBuildEnv, APP_RELEASE: release };
run(["bun", "run", "build"], { cwd: websiteDir, env });
run(["bun", "run", "build"], { cwd: clientDir, env });
run(["bun", "scripts/verify-prod-build.ts"], { cwd: repoRoot, env });

const web = writeWorkerConfig(
	websiteDir,
	"website",
	target,
	release,
	workersDev,
);
const app = writeWorkerConfig(clientDir, "app", target, release, workersDev);
step(`Deploy ${web.name} and ${app.name}`);
deployAll(cf, web, release);
deployAll(cf, app, release);

if (cf.dryRun) {
	console.log(
		`\nDry run: nothing was deployed. Would smoke test ${web.url} and ${app.url}.`,
	);
} else {
	step("Smoke test");
	// A new slot's custom domain needs DNS (checked without the local resolver) and a certificate (up to 10 min).
	if (!workersDev && !(await waitForDns(web.url)))
		console.error(`${web.url}: no DNS record yet`);
	const smoke = run(
		[
			"bun",
			"scripts/smoke.ts",
			slot,
			"--website",
			web.url,
			"--app",
			app.url,
			"--timeout",
			"600",
		],
		{
			cwd: websiteDir,
			allowFailure: true,
		},
	);
	console.log(smoke.stdout.trim());
	if (!smoke.ok) process.exit(5);
	console.log(`\nPreview ${slot}: website ${web.url}  app ${app.url}`);
}
