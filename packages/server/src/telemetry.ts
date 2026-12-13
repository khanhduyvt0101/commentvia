/**
 * The telemetry seam of the API: the only server file that imports the telemetry SDK (kit watch, self-hosted).
 * Sends only with `APP_ENV=production` + `WATCH_KEY` + `WATCH_HOST` (set by `host/run-api.sh` from the login Keychain);
 * a no-op in development and tests. Capture points: errors that escape a request (`Bun.serve` `error` in
 * `src/index.ts`) and the process-level handlers `initKit` installs (with a flush on termination signals).
 * Rules: kit/core/docs/standards/tracking.md.
 */
import type { Events } from "@commentvia/util/events";
import { product } from "@commentvia/util/product";
import * as kit from "@kit/watch/kit/node";

/** Call once at process start. True only when items are really sent. */
export const startTelemetry = (): boolean =>
	kit.initKit({
		productId: product.id,
		key: process.env.WATCH_KEY,
		host: process.env.WATCH_HOST,
		release: process.env.APP_RELEASE,
		environment: process.env.APP_ENV,
		service: "api",
	});

export const track: kit.Track<Events> = kit.track;
export const { captureHandled, identifyUser, withCapture } = kit;
