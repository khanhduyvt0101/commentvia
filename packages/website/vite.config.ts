import { supportChatEarly } from "@kit/support-chat/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
	clearScreen: false,
	envDir: "../..",
	// supportChatEarly: the support chat launcher at first paint, as a file in <head> (no inline script).
	plugins: [react(), supportChatEarly()],
	// One React: kit/core/support-chat has its own dev copy of react, and a second copy in the bundle makes every
	// hook throw (blank page).
	resolve: { dedupe: ["react", "react-dom"] },
	// zod schemas are built at module scope in @commentvia/util; marking zod calls pure lets the landing page drop
	// the schemas it never uses (landing JS budget: 90 kB gzip). The checker page still loads zod for its decoder.
	build: { rolldownOptions: { treeshake: { manualPureFunctions: ["z"] } } },
	server: {
		port: 41410,
		strictPort: true,
	},
});
