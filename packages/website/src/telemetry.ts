/**
 * The telemetry seam of the website: the only file the app imports for telemetry (kit watch, self-hosted).
 * The SDK itself (`./telemetry-kit.ts`) is a separate chunk loaded after the page's load event and an idle moment,
 * so it stays off the landing page's critical path; calls made before it arrives are queued and replayed.
 * Sends only from a production build (`VITE_APP_ENV=production` + ingest key + host, baked in by
 * `scripts/deploy.ts`) on commentvia.com or www; a no-op everywhere else. Do Not Track is respected.
 * Rules: kit/core/docs/standards/tracking.md.
 */
import type { Events } from "@commentvia/util/events";
import type { Track } from "@kit/watch/kit/events";
import { loadChunk, recoverFromChunkError } from "./lib/chunks";

type Kit = typeof import("./telemetry-kit");

let kit: Kit | undefined;
const queue: Array<(loaded: Kit) => void> = [];

function whenLoaded(call: (loaded: Kit) => void): void {
	if (kit) call(kit);
	else queue.push(call);
}

export const track: Track<Events> = ((...args: unknown[]) =>
	whenLoaded((loaded) =>
		(loaded.track as (...rest: unknown[]) => void)(...args),
	)) as Track<Events>;

export function captureHandled(
	...args: Parameters<Kit["captureHandled"]>
): void {
	whenLoaded((loaded) => loaded.captureHandled(...args));
}

/** For a lazy chunk that failed after its retries: reload once, report only a failure that a reload did not fix. */
export function handleChunkError(error: unknown, where: string): void {
	void recoverFromChunkError(error).then((recovery) => {
		if (recovery === "failed") captureHandled(error, { where });
	});
}

/** Page views, uncaught errors and web vitals; replay stays off. Call once, in the browser. */
export function initTelemetry(): void {
	const load = () => {
		loadChunk(() => import("./telemetry-kit")).then(
			(loaded) => {
				loaded.start();
				kit = loaded;
				for (const call of queue.splice(0)) call(loaded);
			},
			// The page works without it, and without the SDK there is nothing to report with.
			(error) => console.warn("telemetry did not load", error),
		);
	};
	const idle = () => {
		if ("requestIdleCallback" in window) {
			window.requestIdleCallback(load, { timeout: 4000 });
		} else {
			setTimeout(load, 1500);
		}
	};
	if (document.readyState === "complete") idle();
	else window.addEventListener("load", idle, { once: true });
}
