import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, type Plugin } from "vite";

/** `healthz.json` next to the app (kit pattern): the rollout polls it, pinned to the new version, before moving traffic. */
const healthz = (): Plugin => ({
	name: "commentvia-healthz",
	generateBundle() {
		if (this.environment.name !== "client") {
			return;
		}
		const release = process.env.APP_RELEASE ?? "dev";
		this.emitFile({
			type: "asset",
			fileName: "healthz.json",
			source: JSON.stringify({ ok: true, product: "commentvia", release }),
		});
	},
});

export default defineConfig({
	clearScreen: false,
	envDir: "../..",
	plugins: [tailwindcss(), reactRouter(), healthz()],
	resolve: {
		// One React: kit/core/support-chat has its own dev copy of react, and a second copy in the bundle makes every
		// hook throw (blank page).
		dedupe: ["react", "react-dom"],
		tsconfigPaths: true,
	},
	server: {
		port: 41411,
		strictPort: true,
	},
});
