/** Production origins baked into both builds (also for previews, so a preview serves the same bytes as production). */
export const prodBuildEnv = {
	REQUIRE_PROD_URLS: "true",
	VITE_API_URL: "https://api.commentvia.com",
	VITE_APP_URL: "https://app.commentvia.com",
	VITE_WEBSITE_URL: "https://commentvia.com",
	VITE_COMMENTVIA_LOCAL: "false",
};

const keychain = (service: string): string | undefined => {
	const out = Bun.spawnSync(
		["/usr/bin/security", "find-generic-password", "-s", service, "-w"],
		{ stdout: "pipe", stderr: "ignore" },
	);
	const value = out.stdout.toString().trim();
	return out.success && value ? value : undefined;
};

/**
 * Kit watch config of a production build only (previews carry no key, tracking.md rule 1): the ingest base URL
 * (`WATCH_HOST`, else login Keychain `watch-ingest-host`) and the write-only ingest key (`WATCH_KEY`, else Keychain
 * `watch-ingest-key-commentvia`). Public by design once in the bundle, but never committed. Throws when one is missing.
 */
export function prodWatchEnv(release: string): Record<string, string> {
	const host = process.env.WATCH_HOST || keychain("watch-ingest-host");
	const key = process.env.WATCH_KEY || keychain("watch-ingest-key-commentvia");
	if (!host || !key)
		throw new Error(
			"watch config missing: set WATCH_HOST/WATCH_KEY or the Keychain items watch-ingest-host and watch-ingest-key-commentvia",
		);
	return {
		VITE_APP_ENV: "production",
		VITE_APP_RELEASE: release,
		VITE_WATCH_HOST: host.replace(/\/+$/, ""),
		VITE_WATCH_KEY: key,
	};
}
