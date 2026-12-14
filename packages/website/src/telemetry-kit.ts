/**
 * The kit watch entry of the website, loaded lazily by the seam in `./telemetry.ts` (after the page's load event
 * and an idle moment) so the SDK stays off the landing page's critical path. Import `./telemetry`, not this file.
 */
import { hostsFor } from "@commentvia/util/hosts";
import { product } from "@commentvia/util/product";
import { captureHandled, initKit, track } from "@kit/watch/kit/browser";

export { captureHandled, track };

/** Page views, uncaught errors and web vitals; replay stays off. */
export function start(): void {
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
