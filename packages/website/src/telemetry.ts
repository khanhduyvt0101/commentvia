/**
 * The telemetry seam of the website: the only file here that imports the telemetry SDK (kit watch, self-hosted).
 * Sends only from a production build (`VITE_APP_ENV=production` + ingest key + host, baked in by
 * `scripts/deploy.ts`) on commentvia.com or www; a no-op everywhere else. Do Not Track is respected.
 * Rules: kit/core/docs/standards/tracking.md.
 */
import type { Events } from "@commentvia/util/events";
import { hostsFor } from "@commentvia/util/hosts";
import { product } from "@commentvia/util/product";
import { initKit, track as kitTrack } from "@kit/watch/kit/browser";
import type { Track } from "@kit/watch/kit/events";

export { captureHandled } from "@kit/watch/kit/browser";

export const track: Track<Events> = kitTrack;

/** Page views, uncaught errors and web vitals; replay stays off. Call once, in the browser. */
export function initTelemetry(): void {
	const { website } = hostsFor({ kind: "production" });
	initKit({
		productId: product.id,
		key: import.meta.env.VITE_WATCH_KEY,
		host: import.meta.env.VITE_WATCH_HOST,
		release: import.meta.env.VITE_APP_RELEASE,
		environment: import.meta.env.VITE_APP_ENV,
		service: "web",
		productionOrigins: [website, website.replace("://", "://www.")],
	});
}
