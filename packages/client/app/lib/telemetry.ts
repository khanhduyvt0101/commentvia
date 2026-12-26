/**
 * The telemetry seam of the app: the only file here that imports the telemetry SDK (kit watch, self-hosted).
 * Sends only from a production build (`VITE_APP_ENV=production` + ingest key + host, baked in by
 * `packages/website/scripts/deploy.ts`) on the production origin; a no-op everywhere else.
 * Rules: kit/core/docs/standards/tracking.md.
 */
import type { Events } from "@commentvia/util/events";
import { hostsFor } from "@commentvia/util/hosts";
import { product } from "@commentvia/util/product";
import { initKit, track as kitTrack } from "@kit/watch/kit/browser";
import type { Track } from "@kit/watch/kit/events";

export {
	captureException,
	captureHandled,
	identifyUser,
	resetUser,
} from "@kit/watch/kit/browser";

export const track: Track<Events> = kitTrack;

/** Page views, uncaught errors and web vitals; replay stays off. Call once, in the browser. */
export function initTelemetry(): void {
	initKit({
		productId: product.id,
		key: import.meta.env.VITE_WATCH_KEY,
		host: import.meta.env.VITE_WATCH_HOST,
		release: import.meta.env.VITE_APP_RELEASE,
		environment: import.meta.env.VITE_APP_ENV,
		service: "app",
		productionOrigins: [hostsFor({ kind: "production" }).app],
		// Web vitals only where their library runs: it calls `Array.prototype.at` (Chrome 92+, Safari 15.4+) and
		// throws on every metric without it.
		sdk: { webVitals: typeof Array.prototype.at === "function" },
	});
}
