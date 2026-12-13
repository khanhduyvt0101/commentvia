/**
 * `bun run smoke production|<slot> [--website <url>] [--app <url>] [--timeout <seconds>]`
 *
 * Read-only checks of the website and app Workers. Polls the website's `/healthz` and the app's `/healthz.json` until
 * healthy (no fixed sleep), then checks the URLs visitors, crawlers and Meta's reviewers depend on. Exit code 0 = all
 * passed, 5 = a check failed. The API (Mac mini, launchd) has its own health probes in
 * `bun run release:api` (packages/server/scripts/release-api.ts).
 */
import { hostsFor, isSlot, type Target } from "@commentvia/util/hosts";
import { waitForHealth } from "./lib/health.ts";
import { dohFetch } from "./lib/resolve.ts";
import { option, positionals } from "./lib/run.ts";

const targetName = positionals(["website", "app", "timeout"])[0] ?? "";
if (targetName !== "production" && !isSlot(targetName)) {
	console.error(
		`Target "${targetName}": name production or a preview slot (there is no default).`,
	);
	process.exit(1);
}
const target: Target =
	targetName === "production"
		? { kind: "production" }
		: { kind: "preview", slot: targetName };
const website = option("website") ?? hostsFor(target).website;
const app = option("app") ?? hostsFor(target).app;
const timeoutMs = Number(option("timeout") ?? 120) * 1000;
let failures = 0;

async function check(
	label: string,
	fn: () => Promise<string | undefined>,
): Promise<void> {
	let problem: string | undefined;
	try {
		problem = await fn();
	} catch (error) {
		problem = error instanceof Error ? error.message : String(error);
	}
	if (problem) failures++;
	console.log(
		`${problem ? "FAIL" : "ok  "} ${label}${problem ? `: ${problem}` : ""}`,
	);
}

const get = (url: string) =>
	dohFetch(url, {
		redirect: "manual",
		headers: { "user-agent": "kit-smoke" },
		signal: AbortSignal.timeout(20_000),
	});

function page(url: string, status: number, needle?: string, location?: string) {
	return check(
		`${url} -> ${status}${needle ? ` with "${needle}"` : ""}${location ? ` to ${location}` : ""}`,
		async () => {
			const response = await get(url);
			if (response.status !== status) return `status ${response.status}`;
			if (location && response.headers.get("location") !== location)
				return `location ${response.headers.get("location")}`;
			return needle && !(await response.text()).includes(needle)
				? "content missing"
				: undefined;
		},
	);
}

for (const [label, url] of [
	["website", `${website}/healthz`],
	["app", `${app}/healthz.json`],
] as const) {
	await check(`${label} ${url} healthy`, async () => {
		const health = await waitForHealth(url, { timeoutMs });
		return health.ok
			? undefined
			: `${health.detail} after ${Math.round(health.waitedMs / 1000)} s`;
	});
}
if (failures === 0) {
	await page(`${website}/`, 200, "CommentVia");
	await page(`${website}/en`, 308, undefined, "/en/");
	for (const path of [
		"/en/",
		"/vi/",
		"/en/privacy/",
		"/en/terms/",
		"/en/data-deletion/",
	])
		await page(`${website}${path}`, 200, "CommentVia");
	await page(
		`${website}/robots.txt`,
		200,
		"Sitemap: https://commentvia.com/sitemap.xml",
	);
	await page(`${website}/sitemap.xml`, 200, "<urlset");
	await page(`${website}/this-page-does-not-exist`, 404, "Page not found");
	await page(`${app}/`, 200, "entry.client");
	await page(`${app}/dashboard`, 200, "entry.client");
	await page(`${app}/auth/sign-in`, 200, "entry.client");
}

console.log(
	failures ? `\n${failures} smoke check(s) failed` : "\nSmoke passed",
);
process.exit(failures ? 5 : 0);
