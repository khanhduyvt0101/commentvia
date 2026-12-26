/**
 * Lazy chunks that do not arrive: the network dropped the request, or the tab is older than the last deploy and its
 * hashed files are gone. Each load is retried; then the page reloads once (new HTML, new file names). Only a failure
 * after that reload is a real error. The prerendered page stays readable all the time.
 */
const patterns = [
	/Importing a module script failed/i, // Safari
	/Failed to fetch dynamically imported module/i, // Chrome
	/error loading dynamically imported module/i, // Firefox
];
const key = "commentvia-chunk-reload";
const reloadWindowMs = 60_000;

export function isChunkError(error: unknown): boolean {
	return (
		error instanceof Error &&
		patterns.some((pattern) => pattern.test(error.message))
	);
}

/** Runs a dynamic import, again after each delay while its file does not arrive. */
export async function loadChunk<T>(
	load: () => Promise<T>,
	delaysMs: readonly number[] = [400, 1500],
): Promise<T> {
	for (const delay of delaysMs) {
		try {
			return await load();
		} catch (error) {
			if (!isChunkError(error)) throw error;
			await new Promise((resolve) => setTimeout(resolve, delay));
		}
	}
	return load();
}

export type Recovery = "reloaded" | "offline" | "failed";

type Browser = {
	storage: () => Pick<Storage, "getItem" | "setItem">;
	/** Whether the page itself can be fetched: a reload without a network would replace it with an error page. */
	reachable: () => Promise<boolean>;
	reload: () => void;
	now: () => number;
};

const browser: Browser = {
	storage: () => window.sessionStorage,
	reachable: () =>
		fetch(window.location.href, { cache: "reload" }).then(
			(response) => response.ok,
			() => false,
		),
	reload: () => window.location.reload(),
	now: Date.now,
};

/**
 * Reloads the page for a chunk that did not arrive, at most once a minute. `offline`: nothing to do or report, the
 * visitor has no connection; `failed`: a real error, report it.
 */
export async function recoverFromChunkError(
	error: unknown,
	env: Browser = browser,
): Promise<Recovery> {
	if (!isChunkError(error)) return "failed";
	if (!(await env.reachable())) return "offline";
	try {
		const storage = env.storage();
		const last = Number(storage.getItem(key));
		if (last && env.now() - last < reloadWindowMs) return "failed";
		storage.setItem(key, String(env.now()));
	} catch {
		return "failed"; // Storage blocked: never risk a reload loop.
	}
	env.reload();
	return "reloaded";
}
